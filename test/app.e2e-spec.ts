import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';

/**
 * Pruebas de extremo a extremo (E2E).
 *
 * Comprueban el funcionamiento de la aplicación
 * mediante solicitudes HTTP reales al servidor de pruebas.
 */
describe('API Inventario Tecnológico (e2e)', () => {
  let app: INestApplication;

  // Inicializa la aplicación antes de ejecutar las pruebas.
  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      }).compile();

    app = moduleFixture.createNestApplication();

    await app.init();
  });

  // Cierra la aplicación al finalizar todas las pruebas.
  afterAll(async () => {
    await app.close();
  });

  /**
   * Verifica que la ruta principal del proyecto
   * continúe funcionando correctamente.
   */
  it('GET / debe responder correctamente', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  /**
   * Verifica que el endpoint Health esté disponible
   * y devuelva el estado esperado de la API.
   */
  it('GET /health debe devolver HTTP 200 y estado ok', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({
        status: 'ok',
        service: 'api-inventarios',
      });
  });

  /**
   * Verifica que la respuesta del endpoint Health
   * utilice el formato JSON.
   */
  it('GET /health debe responder en formato JSON', () => {
    return request(app.getHttpServer())
      .get('/health')
      .expect('Content-Type', /json/)
      .expect(200);
  });

  /**
   * Verifica que una ruta inexistente
   * devuelva el código HTTP 404.
   */
  it('GET /ruta-inexistente debe devolver HTTP 404', () => {
    return request(app.getHttpServer())
      .get('/ruta-inexistente')
      .expect(404);
  });
});