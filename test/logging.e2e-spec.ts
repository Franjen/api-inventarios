import { INestApplication, Logger } from '@nestjs/common';

import { Test } from '@nestjs/testing';

import type { MockInstance } from 'vitest';

import request from 'supertest';

import { App } from 'supertest/types';

import { AppModule } from '../src/app.module';

import { configurarApp } from '../src/app.config';

import { PrismaService } from '../src/prisma/prisma.service';

/**
 * Pruebas E2E del interceptor HTTP.
 *
 * Comprueban el comportamiento del interceptor
 * dentro de la aplicación NestJS.
 *
 * Se utiliza una base de datos simulada para evitar
 * modificar información real de Supabase.
 */
describe('LoggingInterceptor (e2e)', () => {
  let app: INestApplication<App>;

  let logSpy: MockInstance<Logger['log']>;
  let warnSpy: MockInstance<Logger['warn']>;
  let errorSpy: MockInstance<Logger['error']>;

  // Simula la consulta utilizada por HealthService.
  const prismaMock = {
    $queryRaw: vi.fn(),
  };

  beforeAll(async () => {
    // Inicializa los módulos reales de la aplicación.
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();

    // Aplica la misma configuración del servidor real.
    configurarApp(app);

    await app.init();
  });

  beforeEach(() => {
    // Restablece la respuesta simulada de PostgreSQL.
    prismaMock.$queryRaw.mockReset();

    prismaMock.$queryRaw.mockResolvedValue([{ resultado: 1 }]);

    // Captura los registros sin imprimirlos en consola.
    logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});

    warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  // 1. Comprueba que Health conserva su respuesta.
  it('debe conservar la respuesta HTTP de health', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          status: 'ok',
          service: 'api-inventarios',
          db: 'ok',
        });
      });
  });

  // 2. Comprueba el registro global del interceptor.
  it('debe registrar GET health con estado 200', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/health 200 \d+\.\d{2} ms$/),
    );
  });

  // 3. Comprueba la exclusión de parámetros.
  it('no debe registrar parametros de consulta', async () => {
    await request(app.getHttpServer())
      .get('/health?prueba=TESTING_FICTICIO')
      .expect(200);

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/health 200 \d+\.\d{2} ms$/),
    );

    expect(logSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('TESTING_FICTICIO'),
    );
  });

  // 4. Comprueba la protección de cabeceras sensibles.
  it('no debe registrar el contenido de Authorization', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .set('Authorization', 'Bearer TOKEN_FICTICIO')
      .expect(200);

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/health 200 \d+\.\d{2} ms$/),
    );

    expect(logSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('TOKEN_FICTICIO'),
    );
  });

  // 5. Comprueba el registro de errores de validación.
  it('debe registrar HTTP 400 como advertencia', async () => {
    await request(app.getHttpServer()).post('/auth/login').send({}).expect(400);

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^POST \/auth\/login 400 \d+\.\d{2} ms$/),
    );
  });

  // 6. Comprueba que no se registran contraseñas.
  it('no debe registrar contrasenas del cuerpo HTTP', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'correo-invalido',
        password: 'PASSWORD_FICTICIO',
      })
      .expect(400);

    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^POST \/auth\/login 400 \d+\.\d{2} ms$/),
    );

    expect(warnSpy).not.toHaveBeenCalledWith(
      expect.stringContaining('PASSWORD_FICTICIO'),
    );
  });

  // 7. Simula una falla de conexión con PostgreSQL.
  it('debe registrar HTTP 503 como error', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(
      new Error('Falla simulada de PostgreSQL'),
    );

    await request(app.getHttpServer()).get('/health').expect(503);

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/health 503 \d+\.\d{2} ms$/),
    );
  });

  // 8. Comprueba que la duración sea válida.
  it('debe registrar una duracion no negativa', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);

    const mensajes = logSpy.mock.calls.map((llamada) => String(llamada[0]));

    const registro = mensajes.find((mensaje) =>
      mensaje.startsWith('GET /health 200 '),
    );

    expect(registro).toBeDefined();

    const coincidencia = registro?.match(/(\d+\.\d{2}) ms$/);

    expect(coincidencia).not.toBeNull();

    expect(Number(coincidencia?.[1])).toBeGreaterThanOrEqual(0);
  });

  // 9. Comprueba que no existan registros duplicados.
  it('debe generar un solo registro por solicitud', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);

    const registros = logSpy.mock.calls.filter((llamada) =>
      String(llamada[0]).startsWith('GET /health 200 '),
    );

    expect(registros).toHaveLength(1);
  });

  // 10. Comprueba la conservación de la seguridad.
  it('debe conservar las cabeceras de seguridad', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect('X-Content-Type-Options', 'nosniff')
      .expect('X-Frame-Options', 'DENY')
      .expect('Cache-Control', 'no-store');
  });

  // 11. Documenta el comportamiento de los guards.
  it('debe conservar el rechazo 401 del guard JWT', async () => {
    await request(app.getHttpServer()).get('/productos').expect(401);

    // Los guards se ejecutan antes del interceptor.
    expect(warnSpy).not.toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/productos 401 /),
    );
  });

  // 12. Comprueba la recuperación después de un error.
  it('debe continuar funcionando despues de un error 503', async () => {
    prismaMock.$queryRaw.mockRejectedValueOnce(
      new Error('Error temporal simulado'),
    );

    await request(app.getHttpServer()).get('/health').expect(503);

    await request(app.getHttpServer()).get('/health').expect(200);

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/health 503 \d+\.\d{2} ms$/),
    );

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/health 200 \d+\.\d{2} ms$/),
    );
  });
});
