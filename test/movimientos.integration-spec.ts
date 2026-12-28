import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import request from 'supertest';
import { randomUUID } from 'node:crypto';

import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.config';
import { PrismaService } from '../src/prisma/prisma.service';
import { TipoMovimiento } from '../src/generated/prisma/enums';

/**
 * Pruebas de integración con PostgreSQL real.
 *
 * Comprueban la persistencia, atomicidad, rollback,
 * concurrencia y restricciones de integridad.
 *
 * Utilizan registros temporales independientes
 * de los productos reales del inventario.
 */
describe.skipIf(process.env.RUN_DB_INTEGRATION !== 'true')(
  'Movimientos - Integracion PostgreSQL',
  () => {
    let app: INestApplication;
    let prisma: PrismaService;

    // Token obtenido mediante el inicio de sesión real.
    let tokenAdmin: string;

    let categoriaId: number | undefined;
    let productoId: number | undefined;

    // Identificador exclusivo para esta ejecución.
    const identificador = randomUUID();

    // Inicializa la aplicación con Prisma real.
    beforeAll(async () => {
      const modulo = await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

      app = modulo.createNestApplication();

      configurarApp(app);

      await app.init();

      prisma = app.get(PrismaService);
      // Obtiene las credenciales desde el entorno local.
      // No imprime ni almacena las contraseñas en el código.
      const config = app.get(ConfigService);

      const login = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: config.getOrThrow<string>('ADMIN_EMAIL'),
          password: config.getOrThrow<string>('ADMIN_PASSWORD'),
        })
        .expect(200);

      tokenAdmin = login.body.accessToken;

      expect(tokenAdmin).toBeTruthy();

      // Crea una categoría exclusiva de testing.
      const categoria = await prisma.categoria.create({
        data: {
          nombre: `TEST-${identificador}`,
          descripcion: 'Categoria temporal de integracion',
        },
      });

      categoriaId = categoria.id;

      // Crea un producto temporal con stock inicial cero.
      const producto = await prisma.producto.create({
        data: {
          sku: `TEST-${identificador}`,
          nombre: 'Laptop Lenovo de testing',
          marca: 'Lenovo',
          precio: 450,
          stock: 0,
          categoriaId,
        },
      });

      productoId = producto.id;

      console.log('Producto temporal:', productoId);
    });

    /**
     * Elimina exclusivamente los registros temporales.
     * No afecta a las categorías o productos existentes.
     */
    afterAll(async () => {
      try {
        if (prisma && productoId !== undefined) {
          await prisma.movimiento.deleteMany({
            where: { productoId },
          });

          await prisma.producto.delete({
            where: { id: productoId },
          });
        }

        if (prisma && categoriaId !== undefined) {
          await prisma.categoria.delete({
            where: { id: categoriaId },
          });
        }
      } finally {
        if (app) {
          await app.close();
        }
      }
    });

    /**
     * Consulta el stock directamente en PostgreSQL.
     */
    async function consultarStock(): Promise<number> {
      const producto = await prisma.producto.findUniqueOrThrow({
        where: { id: productoId },
        select: { stock: true },
      });

      return producto.stock;
    }

    /**
     * Cuenta los movimientos reales del producto temporal.
     */
    async function contarMovimientos(): Promise<number> {
      return prisma.movimiento.count({
        where: { productoId },
      });
    }

    /**
     * Ajusta exclusivamente el producto temporal
     * para establecer las condiciones de cada prueba.
     */
    async function prepararStock(stock: number) {
      await prisma.producto.update({
        where: { id: productoId },
        data: { stock },
      });
    }

    // PRUEBA 1: entrada real de mercancía.
    it('registra una entrada y aumenta el stock', async () => {
      await prepararStock(0);

      const cantidadAnterior = await contarMovimientos();

      await request(app.getHttpServer())
        .post('/movimientos')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          productoId,
          tipo: TipoMovimiento.ENTRADA,
          cantidad: 10,
          motivo: 'Testing entrada real',
        })
        .expect(201);

      expect(await consultarStock()).toBe(10);

      expect(await contarMovimientos()).toBe(cantidadAnterior + 1);

      console.log('ENTRADA: stock 0 -> 10');
    });

    // PRUEBA 2: salida real de mercancía.
    it('registra una salida y disminuye el stock', async () => {
      await prepararStock(10);

      const cantidadAnterior = await contarMovimientos();

      await request(app.getHttpServer())
        .post('/movimientos')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          productoId,
          tipo: TipoMovimiento.SALIDA,
          cantidad: 5,
          motivo: 'Testing salida real',
        })
        .expect(201);

      expect(await consultarStock()).toBe(5);

      expect(await contarMovimientos()).toBe(cantidadAnterior + 1);

      console.log('SALIDA: stock 10 -> 5');
    });

    // PRUEBA 3: protección contra stock insuficiente.
    it('rechaza una salida superior al stock', async () => {
      await prepararStock(5);

      const cantidadAnterior = await contarMovimientos();

      await request(app.getHttpServer())
        .post('/movimientos')
        .set('Authorization', `Bearer ${tokenAdmin}`)
        .send({
          productoId,
          tipo: TipoMovimiento.SALIDA,
          cantidad: 6,
          motivo: 'Testing stock insuficiente',
        })
        .expect(409);

      expect(await consultarStock()).toBe(5);

      expect(await contarMovimientos()).toBe(cantidadAnterior);

      console.log('STOCK INSUFICIENTE: HTTP 409, stock intacto');
    });

    // PRUEBA 4: rollback real de PostgreSQL.
    it('revierte el stock cuando falla el registro', async () => {
      await prepararStock(10);

      const cantidadAnterior = await contarMovimientos();

      let actualizacionEjecutada = false;

      // Provoca un fallo real en la segunda operación
      // utilizando la restricción CHECK de PostgreSQL.
      await expect(
        prisma.$transaction(async (tx) => {
          await tx.producto.update({
            where: { id: productoId },
            data: {
              stock: { decrement: 5 },
            },
          });

          actualizacionEjecutada = true;

          // La cantidad cero viola la restricción SQL.
          await tx.movimiento.create({
            data: {
              productoId: productoId!,
              tipo: TipoMovimiento.SALIDA,
              cantidad: 0,
              motivo: 'Fallo intencional para rollback',
            },
          });
        }),
      ).rejects.toThrow();

      // Comprueba que la primera operación sí se ejecutó.
      expect(actualizacionEjecutada).toBe(true);

      // PostgreSQL debe revertir la actualización.
      expect(await consultarStock()).toBe(10);

      expect(await contarMovimientos()).toBe(cantidadAnterior);

      console.log('ROLLBACK: stock inicial 10, stock final 10');
    });

    // PRUEBA 5: concurrencia real mediante HTTP.
    it('impide stock negativo con solicitudes simultaneas', async () => {
      await prepararStock(5);

      const cantidadAnterior = await contarMovimientos();

      // Envía seis solicitudes simultáneas de una unidad.
      const respuestas = await Promise.all(
        Array.from({ length: 6 }, (_, indice) =>
          request(app.getHttpServer())
            .post('/movimientos')
            .set('Authorization', `Bearer ${tokenAdmin}`)
            .send({
              productoId,
              tipo: TipoMovimiento.SALIDA,
              cantidad: 1,
              motivo: `Testing concurrencia ${indice + 1}`,
            }),
        ),
      );

      const exitosas = respuestas.filter(
        (respuesta) => respuesta.status === 201,
      ).length;

      const rechazadas = respuestas.filter(
        (respuesta) => respuesta.status === 409,
      ).length;

      console.log('CONCURRENCIA:', {
        solicitudes: respuestas.length,
        estados: respuestas.map((respuesta) => respuesta.status),
        exitosas,
        rechazadas,
        stockFinal: await consultarStock(),
      });

      expect(exitosas).toBe(5);
      expect(rechazadas).toBe(1);

      expect(await consultarStock()).toBe(0);

      expect(await contarMovimientos()).toBe(cantidadAnterior + 5);
    });

    // PRUEBA 6: restricción real de stock negativo.
    it('PostgreSQL rechaza stock negativo', async () => {
      await prepararStock(5);

      await expect(
        prisma.producto.update({
          where: { id: productoId },
          data: { stock: -1 },
        }),
      ).rejects.toThrow();

      expect(await consultarStock()).toBe(5);

      console.log('CHECK STOCK: valor negativo rechazado');
    });

    // PRUEBA 7: restricción real de cantidad positiva.
    it('PostgreSQL rechaza movimientos con cantidad cero', async () => {
      const cantidadAnterior = await contarMovimientos();

      await expect(
        prisma.movimiento.create({
          data: {
            productoId: productoId!,
            tipo: TipoMovimiento.ENTRADA,
            cantidad: 0,
            motivo: 'Testing restriccion SQL',
          },
        }),
      ).rejects.toThrow();

      expect(await contarMovimientos()).toBe(cantidadAnterior);

      console.log('CHECK CANTIDAD: valor cero rechazado');
    });
    // PRUEBA 8: autorización real del rol BODEGUERO.
    it('BODEGUERO puede registrar movimientos', async () => {
      const email = `test-${randomUUID()}@inventario.local`;
      const password = randomUUID();

      let usuarioId: number | undefined;

      try {
        // Registra un usuario temporal mediante la API.
        const registro = await request(app.getHttpServer())
          .post('/auth/register')
          .send({
            nombre: 'Bodeguero de integracion',
            email,
            password,
          })
          .expect(201);

        usuarioId = registro.body.id;

        expect(registro.body.rol).toBe('BODEGUERO');

        // Inicia sesión con las credenciales temporales.
        const login = await request(app.getHttpServer())
          .post('/auth/login')
          .send({
            email,
            password,
          })
          .expect(200);

        const tokenBodega = login.body.accessToken;

        expect(tokenBodega).toBeTruthy();

        // Prepara exclusivamente el producto temporal.
        await prepararStock(0);

        const cantidadAnterior = await contarMovimientos();

        // Comprueba que el bodeguero puede registrar entradas.
        await request(app.getHttpServer())
          .post('/movimientos')
          .set('Authorization', `Bearer ${tokenBodega}`)
          .send({
            productoId,
            tipo: TipoMovimiento.ENTRADA,
            cantidad: 3,
            motivo: 'Testing permisos BODEGUERO',
          })
          .expect(201);

        expect(await consultarStock()).toBe(3);

        expect(await contarMovimientos()).toBe(cantidadAnterior + 1);

        console.log('BODEGUERO: movimiento autorizado, stock 0 -> 3');
      } finally {
        // Elimina únicamente el usuario temporal.
        if (usuarioId !== undefined) {
          await prisma.usuario.delete({
            where: { id: usuarioId },
          });
        }
      }
    });
  },
);
