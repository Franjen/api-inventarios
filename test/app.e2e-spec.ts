import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { vi } from 'vitest';
import request from 'supertest';
import { peticionAutenticada } from './helpers/auth.helper';
import { configurarApp } from '../src/app.config';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * Pruebas de extremo a extremo (E2E).
 *
 * Verifican el comportamiento de la API mediante
 * solicitudes HTTP utilizando Supertest.
 *
 * Se simula PrismaService para evitar depender
 * de una conexión externa durante las pruebas.
 */
describe('API Inventario Tecnológico (e2e)', () => {
  let app: INestApplication;

  // Simula las consultas realizadas a PostgreSQL.
  const prismaMock = {
    $queryRaw: vi.fn(),
  };

  /**
   * Inicializa la aplicación de pruebas y reemplaza
   * PrismaService por una implementación simulada.
   */
  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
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

  // Restablece la conexión simulada antes de cada prueba.
  beforeEach(() => {
    prismaMock.$queryRaw.mockReset();

    prismaMock.$queryRaw.mockResolvedValue([{ resultado: 1 }]);
  });

  // Libera los recursos al finalizar las pruebas.
  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  /**
   * Prueba 1: verifica la ruta principal.
   */
  it('GET / debe responder correctamente', async () => {
    await peticionAutenticada(app).get('/').expect(200).expect('Hello World!');
  });

  /**
   * Prueba 2: verifica la disponibilidad de la API.
   */
  it('GET /health debe devolver HTTP 200', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);
  });

  /**
   * Prueba 3: verifica el contenido de la respuesta.
   */
  it('GET /health debe devolver el estado correcto', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(respuesta.body).toMatchObject({
      status: 'ok',
      service: 'api-inventarios',
      db: 'ok',
    });
  });

  /**
   * Prueba 4: verifica el formato JSON.
   */
  it('GET /health debe responder en formato JSON', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect('Content-Type', /json/)
      .expect(200);
  });

  /**
   * Prueba 5: verifica la fecha y hora de la respuesta.
   */
  it('GET /health debe incluir un timestamp válido', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    const timestamp = respuesta.body.timestamp;

    expect(typeof timestamp).toBe('string');

    expect(new Date(timestamp).toISOString()).toBe(timestamp);
  });

  /**
   * Prueba 6: verifica que Health consulte PostgreSQL.
   */
  it('GET /health debe ejecutar una consulta a PostgreSQL', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);

    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
  });

  /**
   * Prueba 7: simula una caída de la base de datos
   * y verifica el manejo correcto del error HTTP 503.
   */
  it('GET /health debe devolver HTTP 503 si falla PostgreSQL', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(
      new Error('Conexión simulada no disponible'),
    );

    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(503);

    expect(respuesta.body).toMatchObject({
      status: 'error',
      service: 'api-inventarios',
      db: 'error',
    });

    expect(typeof respuesta.body.timestamp).toBe('string');
  });

  /**
   * Prueba 8: verifica el manejo de rutas inexistentes.
   */
  it('GET /ruta-inexistente debe devolver HTTP 404', async () => {
    await request(app.getHttpServer()).get('/ruta-inexistente').expect(404);
  });
  /**
   * Prueba 9: verifica que la ruta principal
   * esté protegida mediante autenticación JWT.
   */
  it('GET / debe devolver HTTP 401 sin token', async () => {
    await request(app.getHttpServer()).get('/').expect(401);
  });
});
