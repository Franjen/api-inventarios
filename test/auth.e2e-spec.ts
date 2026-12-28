import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';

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
import * as bcrypt from 'bcryptjs';

import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.config';
import { PrismaService } from '../src/prisma/prisma.service';
import { Prisma } from '../src/generated/prisma/client';
import { Rol } from '../src/generated/prisma/enums';

import { generarToken, peticionAutenticada } from './helpers/auth.helper';

/**
 * Pruebas E2E de autenticación y autorización.
 *
 * Utiliza los módulos, controladores, servicios
 * y guards reales de NestJS.
 *
 * Únicamente se simula el acceso a PostgreSQL.
 */
describe('Autenticacion y autorizacion E2E', () => {
  let app: INestApplication;
  let passwordHash: string;

  // Credenciales ficticias exclusivas de testing.
  const password = 'InventarioTesting123*';

  const dto = {
    nombre: 'Bodeguero de Testing',
    email: 'bodeguero@inventario.local',
    password,
  };

  const usuario = {
    id: 2,
    nombre: dto.nombre,
    email: dto.email,
    rol: Rol.BODEGUERO,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const categoria = {
    id: 1,
    nombre: 'Computadoras',
    descripcion: 'Equipos tecnologicos',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Simula las operaciones necesarias de Prisma.
  const prismaMock = {
    $queryRaw: vi.fn(),

    usuario: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },

    categoria: {
      create: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },

    producto: {
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },

    $transaction: vi.fn(),
  };

  // Inicializa la aplicación con la seguridad real.
  beforeAll(async () => {
    passwordHash = await bcrypt.hash(password, 4);

    const modulo = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = modulo.createNestApplication();

    configurarApp(app);

    await app.init();
  });

  // Restablece las simulaciones antes de cada prueba.
  beforeEach(() => {
    vi.resetAllMocks();

    prismaMock.$queryRaw.mockResolvedValue([{ resultado: 1 }]);
  });

  // Libera los recursos de NestJS.
  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  // PRUEBA 1: Health debe continuar siendo público.
  it('GET /health permite acceso sin token (200)', async () => {
    await request(app.getHttpServer()).get('/health').expect(200);
  });

  // PRUEBA 2: protección de categorías.
  it('GET /categorias rechaza acceso sin token (401)', async () => {
    await request(app.getHttpServer()).get('/categorias').expect(401);

    expect(prismaMock.categoria.findMany).not.toHaveBeenCalled();
  });

  // PRUEBA 3: protección de productos.
  it('GET /productos rechaza acceso sin token (401)', async () => {
    await request(app.getHttpServer()).get('/productos').expect(401);
  });

  // PRUEBA 4: protección de movimientos.
  it('POST /movimientos rechaza acceso sin token (401)', async () => {
    await request(app.getHttpServer())
      .post('/movimientos')
      .send({
        productoId: 1,
        tipo: 'ENTRADA',
        cantidad: 5,
      })
      .expect(401);

    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  // PRUEBA 5: registro público seguro.
  it('POST /auth/register crea un BODEGUERO (201)', async () => {
    prismaMock.usuario.create.mockResolvedValue(usuario);

    const respuesta = await request(app.getHttpServer())
      .post('/auth/register')
      .send(dto)
      .expect(201);

    expect(respuesta.body.rol).toBe(Rol.BODEGUERO);

    expect(respuesta.body).not.toHaveProperty('passwordHash');

    expect(respuesta.body).not.toHaveProperty('password');

    const argumento = prismaMock.usuario.create.mock.calls[0][0];

    expect(argumento.data.rol).toBe(Rol.BODEGUERO);

    expect(await bcrypt.compare(password, argumento.data.passwordHash)).toBe(
      true,
    );
  });

  // PRUEBA 6: impide el registro público como ADMIN.
  it('POST /auth/register rechaza asignacion de rol ADMIN (400)', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        ...dto,
        rol: Rol.ADMIN,
      })
      .expect(400);

    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  // PRUEBA 7: validación de correo electrónico.
  it('POST /auth/register rechaza correo invalido (400)', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        ...dto,
        email: 'correo-invalido',
      })
      .expect(400);

    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  // PRUEBA 8: validación de contraseña.
  it('POST /auth/register rechaza contrasena corta (400)', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        ...dto,
        password: '123',
      })
      .expect(400);

    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  // PRUEBA 9: correo duplicado.
  it('POST /auth/register rechaza correo duplicado (409)', async () => {
    prismaMock.usuario.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Correo duplicado', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );

    await request(app.getHttpServer())
      .post('/auth/register')
      .send(dto)
      .expect(409);
  });

  // PRUEBA 10: inicio de sesión y JWT real.
  it('POST /auth/login devuelve un JWT valido (200)', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      ...usuario,
      passwordHash,
    });

    const respuesta = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: dto.email,
        password,
      })
      .expect(200);

    expect(respuesta.body.tokenType).toBe('Bearer');

    expect(respuesta.body.accessToken).toBeTruthy();

    const jwtService = app.get(JwtService);

    const payload = await jwtService.verifyAsync(respuesta.body.accessToken);

    expect(payload).toMatchObject({
      sub: usuario.id,
      email: usuario.email,
      rol: Rol.BODEGUERO,
    });

    expect(payload.exp).toBeGreaterThan(payload.iat);

    expect(respuesta.body.usuario).not.toHaveProperty('passwordHash');
  });

  // PRUEBA 11: contraseña incorrecta.
  it('POST /auth/login rechaza contrasena incorrecta (401)', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      ...usuario,
      passwordHash,
    });

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: dto.email,
        password: 'ClaveIncorrecta123',
      })
      .expect(401);
  });

  // PRUEBA 12: correo inexistente.
  it('POST /auth/login rechaza usuario inexistente (401)', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(null);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: dto.email,
        password,
      })
      .expect(401);
  });

  // PRUEBA 13: protección del perfil.
  it('GET /auth/me rechaza acceso sin token (401)', async () => {
    await request(app.getHttpServer()).get('/auth/me').expect(401);
  });

  // PRUEBA 14: consulta del perfil autenticado.
  it('GET /auth/me devuelve el perfil sin contrasena (200)', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(usuario);

    const respuesta = await peticionAutenticada(app, Rol.BODEGUERO)
      .get('/auth/me')
      .expect(200);

    expect(respuesta.body.id).toBe(usuario.id);
    expect(respuesta.body.rol).toBe(Rol.BODEGUERO);

    expect(respuesta.body).not.toHaveProperty('passwordHash');

    expect(respuesta.body).not.toHaveProperty('password');
  });

  // PRUEBA 15: manipulación de la firma JWT.
  it('rechaza un JWT manipulado (401)', async () => {
    const token = generarToken(app);

    const partes = token.split('.');
    const firma = partes[2];

    partes[2] = (firma[0] === 'A' ? 'B' : 'A') + firma.substring(1);

    await request(app.getHttpServer())
      .get('/categorias')
      .set('Authorization', `Bearer ${partes.join('.')}`)
      .expect(401);

    expect(prismaMock.categoria.findMany).not.toHaveBeenCalled();
  });

  // PRUEBA 16: expiración del JWT.
  it('rechaza un JWT expirado (401)', async () => {
    const jwtService = app.get(JwtService);

    const token = jwtService.sign(
      {
        sub: 1,
        email: 'admin@inventario.local',
        rol: Rol.ADMIN,
      },
      {
        expiresIn: -10,
      },
    );

    await request(app.getHttpServer())
      .get('/categorias')
      .set('Authorization', `Bearer ${token}`)
      .expect(401);
  });

  // PRUEBA 17: ambos roles pueden consultar categorías.
  it.each([Rol.ADMIN, Rol.BODEGUERO])(
    'permite consultar categorias al rol %s (200)',
    async (rol) => {
      prismaMock.categoria.findMany.mockResolvedValue([categoria]);

      await peticionAutenticada(app, rol).get('/categorias').expect(200);
    },
  );

  // PRUEBA 18: administrador autorizado.
  it('ADMIN puede crear categorias (201)', async () => {
    prismaMock.categoria.create.mockResolvedValue(categoria);

    await peticionAutenticada(app, Rol.ADMIN)
      .post('/categorias')
      .send({
        nombre: 'Computadoras',
      })
      .expect(201);

    expect(prismaMock.categoria.create).toHaveBeenCalledOnce();
  });

  // PRUEBA 19: bodeguero sin permisos administrativos.
  it('BODEGUERO no puede crear categorias (403)', async () => {
    await peticionAutenticada(app, Rol.BODEGUERO)
      .post('/categorias')
      .send({
        nombre: 'Computadoras',
      })
      .expect(403);

    expect(prismaMock.categoria.create).not.toHaveBeenCalled();
  });

  // PRUEBA 20: protección de actualización de categorías.
  it('BODEGUERO no puede actualizar categorias (403)', async () => {
    await peticionAutenticada(app, Rol.BODEGUERO)
      .patch('/categorias/1')
      .send({
        nombre: 'Monitores',
      })
      .expect(403);

    expect(prismaMock.categoria.update).not.toHaveBeenCalled();
  });

  // PRUEBA 21: protección de eliminación de categorías.
  it('BODEGUERO no puede eliminar categorias (403)', async () => {
    await peticionAutenticada(app, Rol.BODEGUERO)
      .delete('/categorias/1')
      .expect(403);

    expect(prismaMock.categoria.delete).not.toHaveBeenCalled();
  });

  // PRUEBA 22: protección de creación de productos.
  it('BODEGUERO no puede crear productos (403)', async () => {
    await peticionAutenticada(app, Rol.BODEGUERO)
      .post('/productos')
      .send({
        sku: 'LAP-001',
        nombre: 'Laptop Lenovo',
        precio: 450,
        categoriaId: 1,
      })
      .expect(403);

    expect(prismaMock.producto.create).not.toHaveBeenCalled();
  });

  // PRUEBA 23: protección de actualización de productos.
  it('BODEGUERO no puede actualizar productos (403)', async () => {
    await peticionAutenticada(app, Rol.BODEGUERO)
      .patch('/productos/1')
      .send({
        precio: 500,
      })
      .expect(403);

    expect(prismaMock.producto.update).not.toHaveBeenCalled();
  });

  // PRUEBA 24: protección de eliminación de productos.
  it('BODEGUERO no puede eliminar productos (403)', async () => {
    await peticionAutenticada(app, Rol.BODEGUERO)
      .delete('/productos/1')
      .expect(403);

    expect(prismaMock.producto.delete).not.toHaveBeenCalled();
  });

  // PRUEBA 25: validación posterior a la autorización.
  it('ADMIN no puede crear categorias vacias (400)', async () => {
    await peticionAutenticada(app, Rol.ADMIN)
      .post('/categorias')
      .send({
        nombre: '',
      })
      .expect(400);

    expect(prismaMock.categoria.create).not.toHaveBeenCalled();
  });

  // PRUEBA 26: campos no permitidos.
  it('ADMIN no puede enviar campos desconocidos (400)', async () => {
    await peticionAutenticada(app, Rol.ADMIN)
      .post('/categorias')
      .send({
        nombre: 'Computadoras',
        stock: 100,
      })
      .expect(400);

    expect(prismaMock.categoria.create).not.toHaveBeenCalled();
  });
});
