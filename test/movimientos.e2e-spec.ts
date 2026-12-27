
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.config';
import { PrismaService } from '../src/prisma/prisma.service';
import { Prisma } from '../src/generated/prisma/client';
import { TipoMovimiento } from '../src/generated/prisma/enums';

/**
 * Pruebas de extremo a extremo del módulo de movimientos.
 *
 * Verifican las rutas HTTP, validaciones, transacciones
 * simuladas, excepciones, paginación y filtros.
 *
 * Prisma se reemplaza por mocks para evitar modificaciones
 * en la base de datos real de Supabase.
 */
describe('Movimientos (e2e)', () => {
  let app: INestApplication;

  // Datos válidos para registrar una entrada.
  const entrada = {
    productoId: 1,
    tipo: TipoMovimiento.ENTRADA,
    cantidad: 10,
    motivo: 'Ingreso de laptops Lenovo',
  };

  // Datos válidos para registrar una salida.
  const salida = {
    productoId: 1,
    tipo: TipoMovimiento.SALIDA,
    cantidad: 5,
    motivo: 'Entrega de laptops Lenovo',
  };

  // Movimiento utilizado como respuesta simulada.
  const movimiento = {
    id: 1,
    ...entrada,
    createdAt: new Date('2026-12-27T12:00:00Z'),
    producto: {
      id: 1,
      sku: 'LAP-001',
      nombre: 'Laptop Lenovo V15',
      stock: 10,
    },
  };

  // Cliente interno de la transacción.
  const txMock = {
    producto: {
      updateMany: vi.fn(),
      findUnique: vi.fn(),
    },
    movimiento: {
      create: vi.fn(),
    },
  };

  // Cliente principal de Prisma.
  const prismaMock = {
    $queryRaw: vi.fn(),
    $transaction: vi.fn(),

    movimiento: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
  };

  // Inicializa NestJS con los módulos reales.
  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PrismaService)
        .useValue(prismaMock)
        .compile();

    app = moduleFixture.createNestApplication();

    // Aplica la misma configuración de la API real.
    configurarApp(app);

    await app.init();
  });

  // Restablece los mocks antes de cada prueba.
  beforeEach(() => {
    vi.resetAllMocks();

    prismaMock.$queryRaw.mockResolvedValue([
      { resultado: 1 },
    ]);

    // Simula transacciones interactivas y por arreglos.
    prismaMock.$transaction.mockImplementation(
      async (
        operaciones:
          | ((tx: typeof txMock) => Promise<unknown>)
          | Promise<unknown>[],
      ) => {
        if (typeof operaciones === 'function') {
          return operaciones(txMock);
        }

        return Promise.all(operaciones);
      },
    );

    txMock.producto.updateMany.mockResolvedValue({
      count: 1,
    });

    txMock.movimiento.create.mockResolvedValue(
      movimiento,
    );

    prismaMock.movimiento.findMany.mockResolvedValue([
      movimiento,
    ]);

    prismaMock.movimiento.count.mockResolvedValue(1);
  });

  // Libera los recursos utilizados por NestJS.
  afterAll(async () => {
    await app.close();
  });

  // PRUEBA 1: registra una entrada correctamente.
  it('POST /movimientos - entrada valida (201)', async () => {
    const respuesta = await request(app.getHttpServer())
      .post('/movimientos')
      .send(entrada)
      .expect(201);

    expect(respuesta.body.tipo).toBe('ENTRADA');
    expect(respuesta.body.cantidad).toBe(10);
    expect(respuesta.body.producto.stock).toBe(10);

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledWith({
      where: {
        id: 1,
        stock: {
          lte: 2147483647 - 10,
        },
      },
      data: {
        stock: {
          increment: 10,
        },
      },
    });
  });

  // PRUEBA 2: registra una salida correctamente.
  it('POST /movimientos - salida valida (201)', async () => {
    txMock.movimiento.create.mockResolvedValue({
      ...movimiento,
      ...salida,
      producto: {
        ...movimiento.producto,
        stock: 5,
      },
    });

    const respuesta = await request(app.getHttpServer())
      .post('/movimientos')
      .send(salida)
      .expect(201);

    expect(respuesta.body.tipo).toBe('SALIDA');
    expect(respuesta.body.producto.stock).toBe(5);

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledWith({
      where: {
        id: 1,
        stock: {
          gte: 5,
        },
      },
      data: {
        stock: {
          decrement: 5,
        },
      },
    });
  });

  // PRUEBA 3: permite movimientos sin motivo.
  it('POST /movimientos - motivo opcional (201)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        productoId: 1,
        tipo: TipoMovimiento.ENTRADA,
        cantidad: 10,
      })
      .expect(201);

    expect(
      txMock.movimiento.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          productoId: 1,
          cantidad: 10,
          motivo: undefined,
        }),
      }),
    );
  });

  // PRUEBA 4: normaliza los espacios del motivo.
  it('POST /movimientos - normaliza motivo (201)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        ...entrada,
        motivo: '  Ingreso de monitores  ',
      })
      .expect(201);

    expect(
      txMock.movimiento.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          motivo: 'Ingreso de monitores',
        }),
      }),
    );
  });

  // PRUEBA 5: producto inexistente en una entrada.
  it('POST /movimientos - entrada sin producto (404)', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue(null);

    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        ...entrada,
        productoId: 999,
      })
      .expect(404);

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 6: producto inexistente en una salida.
  it('POST /movimientos - salida sin producto (404)', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue(null);

    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        ...salida,
        productoId: 999,
      })
      .expect(404);

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 7: protege el stock disponible.
  it('POST /movimientos - stock insuficiente (409)', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue({
      id: 1,
    });

    const respuesta = await request(app.getHttpServer())
      .post('/movimientos')
      .send(salida)
      .expect(409);

    expect(respuesta.body.message).toBe(
      'Stock insuficiente para realizar la salida',
    );

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 8: evita el desbordamiento del stock.
  it('POST /movimientos - stock maximo (409)', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue({
      id: 1,
    });

    const respuesta = await request(app.getHttpServer())
      .post('/movimientos')
      .send(entrada)
      .expect(409);

    expect(respuesta.body.message).toBe(
      'La entrada supera el stock máximo permitido',
    );

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBAS 9 A 12: rechaza cantidades inválidas.
  it.each([-5, 0, 2.5, '10'])(
    'POST /movimientos - cantidad invalida %s (400)',
    async (cantidad) => {
      await request(app.getHttpServer())
        .post('/movimientos')
        .send({
          ...entrada,
          cantidad,
        })
        .expect(400);

      expect(
        prismaMock.$transaction,
      ).not.toHaveBeenCalled();
    },
  );

  // PRUEBA 13: rechaza tipos no autorizados.
  it('POST /movimientos - tipo invalido (400)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        ...entrada,
        tipo: 'VENTA',
      })
      .expect(400);

    expect(
      prismaMock.$transaction,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 14: rechaza identificadores incorrectos.
  it('POST /movimientos - productoId invalido (400)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        ...entrada,
        productoId: 0,
      })
      .expect(400);

    expect(
      prismaMock.$transaction,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 15: protege los campos no autorizados.
  it('POST /movimientos - campo stock prohibido (400)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        ...entrada,
        stock: 500,
      })
      .expect(400);

    expect(
      prismaMock.$transaction,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 16: verifica los campos obligatorios.
  it('POST /movimientos - cuerpo vacio (400)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({})
      .expect(400);

    expect(
      prismaMock.$transaction,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 17: verifica la longitud del motivo.
  it('POST /movimientos - motivo demasiado largo (400)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        ...entrada,
        motivo: 'A'.repeat(256),
      })
      .expect(400);

    expect(
      prismaMock.$transaction,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 18: listado paginado predeterminado.
  it('GET /movimientos - listado (200)', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/movimientos')
      .expect(200);

    expect(respuesta.body.data).toHaveLength(1);

    expect(respuesta.body.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });

  // PRUEBA 19: verifica el cálculo de la paginación.
  it('GET /movimientos - paginacion (200)', async () => {
    prismaMock.movimiento.count.mockResolvedValue(5);

    const respuesta = await request(app.getHttpServer())
      .get('/movimientos?page=2&limit=2')
      .expect(200);

    expect(respuesta.body.meta).toEqual({
      total: 5,
      page: 2,
      limit: 2,
      totalPages: 3,
    });

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 2,
        take: 2,
      }),
    );
  });

  // PRUEBA 20: comprueba el filtro por producto.
  it('GET /movimientos - filtro por producto (200)', async () => {
    await request(app.getHttpServer())
      .get('/movimientos?productoId=1')
      .expect(200);

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          productoId: 1,
        },
      }),
    );
  });

  // PRUEBA 21: comprueba el filtro por tipo.
  it('GET /movimientos - filtro por tipo (200)', async () => {
    await request(app.getHttpServer())
      .get('/movimientos?tipo=ENTRADA')
      .expect(200);

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          tipo: TipoMovimiento.ENTRADA,
        },
      }),
    );
  });

  // PRUEBA 22: combina los filtros disponibles.
  it('GET /movimientos - filtros combinados (200)', async () => {
    await request(app.getHttpServer())
      .get('/movimientos?productoId=1&tipo=ENTRADA')
      .expect(200);

    const where = {
      productoId: 1,
      tipo: TipoMovimiento.ENTRADA,
    };

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );

    expect(
      prismaMock.movimiento.count,
    ).toHaveBeenCalledWith({ where });
  });

  // PRUEBA 23: protege el límite de paginación.
  it('GET /movimientos - limite mayor a 100 (400)', async () => {
    await request(app.getHttpServer())
      .get('/movimientos?limit=101')
      .expect(400);

    expect(
      prismaMock.movimiento.findMany,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 24: rechaza filtros inválidos.
  it('GET /movimientos - tipo invalido (400)', async () => {
    await request(app.getHttpServer())
      .get('/movimientos?tipo=COMPRA')
      .expect(400);

    expect(
      prismaMock.movimiento.findMany,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 25: consulta un movimiento existente.
  it('GET /movimientos/1 - consulta por ID (200)', async () => {
    prismaMock.movimiento.findUnique.mockResolvedValue(
      movimiento,
    );

    const respuesta = await request(app.getHttpServer())
      .get('/movimientos/1')
      .expect(200);

    expect(respuesta.body.id).toBe(1);
    expect(respuesta.body.tipo).toBe('ENTRADA');
  });

  // PRUEBA 26: consulta un movimiento inexistente.
  it('GET /movimientos/999 - no encontrado (404)', async () => {
    prismaMock.movimiento.findUnique.mockResolvedValue(
      null,
    );

    await request(app.getHttpServer())
      .get('/movimientos/999')
      .expect(404);
  });

  // PRUEBA 27: verifica el funcionamiento de ParseIntPipe.
  it('GET /movimientos/abc - ID invalido (400)', async () => {
    await request(app.getHttpServer())
      .get('/movimientos/abc')
      .expect(400);

    expect(
      prismaMock.movimiento.findUnique,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 28: protege el historial de modificaciones.
  it('PATCH /movimientos/1 - ruta no disponible (404)', async () => {
    await request(app.getHttpServer())
      .patch('/movimientos/1')
      .send({
        cantidad: 100,
      })
      .expect(404);

    expect(
      prismaMock.$transaction,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 29: protege el historial de eliminaciones.
  it('DELETE /movimientos/1 - ruta no disponible (404)', async () => {
    await request(app.getHttpServer())
      .delete('/movimientos/1')
      .expect(404);

    expect(
      prismaMock.$transaction,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 30: maneja errores transaccionales de Prisma.
  it('POST /movimientos - error P2028 (503)', async () => {
    prismaMock.$transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'Transaction API error: Transaction expired',
        {
          code: 'P2028',
          clientVersion: '7.10.1',
          meta: {
            error: 'Transaction expired',
          },
        },
      ),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/movimientos')
      .send(entrada)
      .expect(503);

    expect(respuesta.body).toEqual({
      statusCode: 503,
      message:
        'No fue posible completar la transacción. Intente nuevamente más tarde',
    });

    // Comprueba que no se exponen detalles internos.
    expect(respuesta.body.message).not.toContain('P2028');

    expect(respuesta.body.message).not.toContain(
      'Transaction expired',
    );
  });
});
