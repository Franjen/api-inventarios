import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';

import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.config';
import { PrismaService } from '../src/prisma/prisma.service';
import { AuthService } from '../src/auth/auth.service';

import { generarToken } from './helpers/auth.helper';

/**
 * Pruebas de extremo a extremo de las medidas
 * de seguridad del inventario tecnológico.
 */
describe('Seguridad de la API (E2E)', () => {
  let app: INestApplication;

  const origenPermitido = 'https://inventario.example.com';
  const origenNoPermitido = 'https://evil.example';

  // Simula la conexión con PostgreSQL.
  const prismaMock = {
    $queryRaw: vi.fn().mockResolvedValue([{ resultado: 1 }]),
  };

  // Simula la autenticación sin utilizar usuarios reales.
  const authMock = {
    login: vi.fn(),
    register: vi.fn(),
    me: vi.fn(),
  };

  /**
   * Crea una aplicación independiente para cada prueba.
   * Evita compartir los contadores de rate limiting.
   */
  beforeEach(async () => {
    vi.clearAllMocks();

    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .overrideProvider(AuthService)
      .useValue(authMock)
      .compile();

    app = modulo.createNestApplication();

    // Configura un origen autorizado exclusivamente para testing.
    const config = app.get(ConfigService);

    config.set('CORS_ORIGIN', origenPermitido);
    config.set('TRUST_PROXY', '0');

    configurarApp(app);

    await app.init();
  });

  // Libera los recursos después de cada prueba.
  afterEach(async () => {
    await app?.close();
  });

  it('01 - debe mantener disponible el endpoint health', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);
  });

  it('02 - debe impedir la interpretación incorrecta del contenido', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(respuesta.headers['x-content-type-options']).toBe('nosniff');
  });

  it('03 - debe proteger contra clickjacking', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(respuesta.headers['x-frame-options']).toBe('DENY');
  });

  it('04 - debe proteger la información del referente', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(respuesta.headers['referrer-policy']).toBe('no-referrer');
  });

  it('05 - debe impedir el almacenamiento en cache', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(respuesta.headers['cache-control']).toContain('no-store');
  });

  it('06 - debe restringir permisos del navegador', async () => {
    const respuesta = await request(app.getHttpServer())
      .get('/health')
      .expect(200);

    expect(respuesta.headers['permissions-policy']).toContain('camera=()');

    expect(respuesta.headers['permissions-policy']).toContain('microphone=()');

    expect(respuesta.headers['permissions-policy']).toContain('geolocation=()');
  });

  it('07 - debe permitir un origen CORS autorizado', async () => {
    const respuesta = await request(app.getHttpServer())
      .options('/productos')
      .set('Origin', origenPermitido)
      .set('Access-Control-Request-Method', 'GET')
      .expect(204);

    expect(respuesta.headers['access-control-allow-origin']).toBe(
      origenPermitido,
    );
  });

  it('08 - no debe autorizar un origen CORS desconocido', async () => {
    const respuesta = await request(app.getHttpServer())
      .options('/productos')
      .set('Origin', origenNoPermitido)
      .set('Access-Control-Request-Method', 'GET')
      .expect(204);

    expect(respuesta.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('09 - debe bloquear solicitudes CSRF de origen desconocido', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .set('Origin', origenNoPermitido)
      .set('Sec-Fetch-Site', 'cross-site')
      .send({})
      .expect(403);

    expect(authMock.login).not.toHaveBeenCalled();
  });

  it('10 - debe bloquear solicitudes cross-site sin origen', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .set('Sec-Fetch-Site', 'cross-site')
      .send({})
      .expect(403);

    expect(authMock.login).not.toHaveBeenCalled();
  });

  it('11 - debe bloquear el sexto intento de login', async () => {
    // Simula credenciales incorrectas.
    const { UnauthorizedException } = await import('@nestjs/common');

    authMock.login.mockRejectedValue(
      new UnauthorizedException('Credenciales incorrectas'),
    );

    const datos = {
      email: 'seguridad@example.com',
      password: 'Incorrecta123',
    };

    // Las primeras cinco solicitudes llegan al servicio.
    for (let intento = 1; intento <= 5; intento++) {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send(datos)
        .expect(401);
    }

    // La sexta solicitud debe ser bloqueada.
    await request(app.getHttpServer())
      .post('/auth/login')
      .send(datos)
      .expect(429);

    expect(authMock.login).toHaveBeenCalledTimes(5);
  });

  it('12 - debe mantener la proteccion JWT', async () => {
    await request(app.getHttpServer()).get('/productos').expect(401);

    // Comprueba que un JWT alterado tampoco es aceptado.
    const token = generarToken(app);

    await request(app.getHttpServer())
      .get('/productos')
      .set('Authorization', `Bearer ${token}alterado`)
      .expect(401);
  });
});
