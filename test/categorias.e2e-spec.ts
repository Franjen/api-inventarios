
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.config';
import { PrismaService } from '../src/prisma/prisma.service';
import { Prisma } from '../src/generated/prisma/client';

/**
 * Pruebas de extremo a extremo del módulo de categorías.
 *
 * Comprueban las rutas HTTP, validaciones de DTO,
 * operaciones CRUD y manejo de excepciones.
 *
 * Se simula Prisma para no modificar los registros
 * reales almacenados en Supabase.
 */
describe('Categorias (e2e)', () => {
  let app: INestApplication;

  // Categoría utilizada como ejemplo en las pruebas.
  const categoria = {
    id: 1,
    nombre: 'Computadoras',
    descripcion: 'Laptops y computadoras de escritorio',
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };

  // Simulación de las operaciones de Prisma.
  const prismaMock = {
    $queryRaw: vi.fn(),
    categoria: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  /**
   * Genera una excepción conocida de Prisma para
   * comprobar el funcionamiento del filtro global.
   */
  function errorPrisma(codigo: string) {
    return new Prisma.PrismaClientKnownRequestError(
      'Error simulado de Prisma',
      {
        code: codigo,
        clientVersion: '7.10.1',
      },
    );
  }

  // Inicializa la aplicación antes de ejecutar las pruebas.
  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PrismaService)
        .useValue(prismaMock)
        .compile();

    app = moduleFixture.createNestApplication();

    // Reutiliza la configuración de la aplicación real.
    configurarApp(app);

    await app.init();
  });

  // Restablece las simulaciones antes de cada prueba.
  beforeEach(() => {
    vi.resetAllMocks();

    prismaMock.$queryRaw.mockResolvedValue([
      { resultado: 1 },
    ]);
  });

  // Prueba 1: creación correcta de una categoría.
  it('POST /categorias debe devolver HTTP 201', async () => {
    prismaMock.categoria.create.mockResolvedValue(categoria);

    const respuesta = await request(app.getHttpServer())
      .post('/categorias')
      .send({
        nombre: categoria.nombre,
        descripcion: categoria.descripcion,
      })
      .expect(201);

    expect(respuesta.body).toEqual(categoria);

    expect(prismaMock.categoria.create)
      .toHaveBeenCalledOnce();
  });

  // Prueba 2: listado de categorías.
  it('GET /categorias debe devolver HTTP 200', async () => {
    prismaMock.categoria.findMany.mockResolvedValue([
      categoria,
    ]);

    const respuesta = await request(app.getHttpServer())
      .get('/categorias')
      .expect(200);

    expect(respuesta.body).toEqual([categoria]);

    expect(prismaMock.categoria.findMany)
      .toHaveBeenCalledWith({
        orderBy: { nombre: 'asc' },
      });
  });

  // Prueba 3: consulta por identificador.
  it('GET /categorias/1 debe devolver HTTP 200', async () => {
    prismaMock.categoria.findUnique.mockResolvedValue(
      categoria,
    );

    const respuesta = await request(app.getHttpServer())
      .get('/categorias/1')
      .expect(200);

    expect(respuesta.body.id).toBe(1);

    expect(prismaMock.categoria.findUnique)
      .toHaveBeenCalledWith({
        where: { id: 1 },
      });
  });

  // Prueba 4: actualización de una categoría.
  it('PATCH /categorias/1 debe devolver HTTP 200', async () => {
    const actualizada = {
      ...categoria,
      nombre: 'Laptops',
    };

    prismaMock.categoria.update.mockResolvedValue(
      actualizada,
    );

    const respuesta = await request(app.getHttpServer())
      .patch('/categorias/1')
      .send({ nombre: 'Laptops' })
      .expect(200);

    expect(respuesta.body.nombre).toBe('Laptops');

    expect(prismaMock.categoria.update)
      .toHaveBeenCalledOnce();
  });

  // Prueba 5: eliminación de una categoría.
  it('DELETE /categorias/1 debe devolver HTTP 200', async () => {
    prismaMock.categoria.delete.mockResolvedValue(
      categoria,
    );

    const respuesta = await request(app.getHttpServer())
      .delete('/categorias/1')
      .expect(200);

    expect(respuesta.body.id).toBe(1);

    expect(prismaMock.categoria.delete)
      .toHaveBeenCalledWith({
        where: { id: 1 },
      });
  });

  // Prueba 6: rechazo de un nombre vacío.
  it('POST con nombre vacío debe devolver HTTP 400', async () => {
    await request(app.getHttpServer())
      .post('/categorias')
      .send({ nombre: '' })
      .expect(400);

    expect(prismaMock.categoria.create)
      .not.toHaveBeenCalled();
  });

  // Prueba 7: rechazo de nombres con solo espacios.
  it('POST con nombre de espacios debe devolver HTTP 400', async () => {
    await request(app.getHttpServer())
      .post('/categorias')
      .send({ nombre: '   ' })
      .expect(400);

    expect(prismaMock.categoria.create)
      .not.toHaveBeenCalled();
  });

  // Prueba 8: validación de longitud máxima.
  it('POST con nombre mayor a 80 caracteres debe devolver HTTP 400', async () => {
    await request(app.getHttpServer())
      .post('/categorias')
      .send({ nombre: 'A'.repeat(81) })
      .expect(400);

    expect(prismaMock.categoria.create)
      .not.toHaveBeenCalled();
  });

  // Prueba 9: rechazo de propiedades no permitidas.
  it('POST con campo stock debe devolver HTTP 400', async () => {
    await request(app.getHttpServer())
      .post('/categorias')
      .send({
        nombre: 'Computadoras',
        stock: 100,
      })
      .expect(400);

    expect(prismaMock.categoria.create)
      .not.toHaveBeenCalled();
  });

  // Prueba 10: validación de identificadores numéricos.
  it('GET /categorias/abc debe devolver HTTP 400', async () => {
    await request(app.getHttpServer())
      .get('/categorias/abc')
      .expect(400);

    expect(prismaMock.categoria.findUnique)
      .not.toHaveBeenCalled();
  });

  // Prueba 11: consulta de una categoría inexistente.
  it('GET /categorias/999 debe devolver HTTP 404', async () => {
    prismaMock.categoria.findUnique.mockResolvedValue(null);

    const respuesta = await request(app.getHttpServer())
      .get('/categorias/999')
      .expect(404);

    expect(respuesta.body.message)
      .toBe('La categoría 999 no existe');
  });

  // Prueba 12: actualización de un registro inexistente.
  it('PATCH de categoría inexistente debe devolver HTTP 404', async () => {
    prismaMock.categoria.update.mockRejectedValue(
      errorPrisma('P2025'),
    );

    const respuesta = await request(app.getHttpServer())
      .patch('/categorias/999')
      .send({ nombre: 'Monitores' })
      .expect(404);

    expect(respuesta.body.message)
      .toBe('Registro no encontrado');
  });

  // Prueba 13: eliminación de un registro inexistente.
  it('DELETE de categoría inexistente debe devolver HTTP 404', async () => {
    prismaMock.categoria.delete.mockRejectedValue(
      errorPrisma('P2025'),
    );

    const respuesta = await request(app.getHttpServer())
      .delete('/categorias/999')
      .expect(404);

    expect(respuesta.body.message)
      .toBe('Registro no encontrado');
  });

  // Prueba 14: rechazo de nombres duplicados.
  it('POST con categoría duplicada debe devolver HTTP 409', async () => {
    prismaMock.categoria.create.mockRejectedValue(
      errorPrisma('P2002'),
    );

    const respuesta = await request(app.getHttpServer())
      .post('/categorias')
      .send({ nombre: 'Computadoras' })
      .expect(409);

    expect(respuesta.body.message)
      .toBe('Ya existe un registro con ese valor único');
  });

  // Prueba 15: rechazo de un nombre nulo al actualizar.
  it('PATCH con nombre null debe devolver HTTP 400', async () => {
    await request(app.getHttpServer())
      .patch('/categorias/1')
      .send({ nombre: null })
      .expect(400);

    expect(prismaMock.categoria.update)
      .not.toHaveBeenCalled();
  });

  // Libera los recursos utilizados por la aplicación.
  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });
});
