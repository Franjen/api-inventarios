import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import * as bcrypt from 'bcryptjs';

import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { Rol } from '../generated/prisma/enums';

/**
 * Pruebas unitarias del servicio de autenticación.
 * Prisma, JWT y ConfigService se simulan para evitar
 * modificaciones en la base de datos real.
 */
describe('AuthService', () => {
  let service: AuthService;
  let passwordHash: string;

  // Credenciales ficticias utilizadas exclusivamente en testing.
  const password = 'PruebaInventario123*';

  const dto = {
    email: 'bodeguero@inventario.local',
    nombre: 'Usuario de Bodega',
    password,
  };

  // Representa la información pública de un usuario.
  const usuario = {
    id: 1,
    email: dto.email,
    nombre: dto.nombre,
    rol: Rol.BODEGUERO,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Simula las operaciones de PostgreSQL.
  const prismaMock = {
    usuario: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
  };

  // Simula la generación de tokens.
  const jwtMock = {
    signAsync: vi.fn(),
  };

  // Simula las variables de entorno.
  const configMock = {
    get: vi.fn(),
  };

  // Genera un hash real reutilizable durante las pruebas.
  beforeAll(async () => {
    passwordHash = await bcrypt.hash(password, 4);
  });

  // Prepara un entorno independiente para cada prueba.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
        {
          provide: JwtService,
          useValue: jwtMock,
        },
        {
          provide: ConfigService,
          useValue: configMock,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  // PRUEBA 1: creación del servicio.
  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  // PRUEBA 2: registro seguro de un usuario.
  it('debe registrar un usuario con rol BODEGUERO y contraseña cifrada mediante hash', async () => {
    prismaMock.usuario.create.mockResolvedValue(usuario);

    const resultado = await service.register(dto);

    expect(resultado).toEqual(usuario);

    const argumento = prismaMock.usuario.create.mock.calls[0][0];

    expect(argumento.data.rol).toBe(Rol.BODEGUERO);
    expect(argumento.data.email).toBe(dto.email);
    expect(argumento.data.passwordHash).not.toBe(password);

    expect(await bcrypt.compare(password, argumento.data.passwordHash)).toBe(
      true,
    );

    expect(argumento.data).not.toHaveProperty('password');
    expect(argumento.select).not.toHaveProperty('passwordHash');
    expect(resultado).not.toHaveProperty('passwordHash');
  });

  // PRUEBA 3: correo electrónico duplicado.
  it('debe rechazar un correo duplicado con ConflictException', async () => {
    prismaMock.usuario.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('Correo duplicado', {
        code: 'P2002',
        clientVersion: '7.10.1',
      }),
    );

    await expect(service.register(dto)).rejects.toThrow(ConflictException);
  });

  // PRUEBA 4: límite de bytes admitido por bcrypt.
  it('debe rechazar contraseñas superiores a 72 bytes', async () => {
    await expect(
      service.register({
        ...dto,
        password: 'á'.repeat(40),
      }),
    ).rejects.toThrow(BadRequestException);

    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  // PRUEBA 5: errores inesperados de base de datos.
  it('debe propagar errores inesperados de Prisma', async () => {
    prismaMock.usuario.create.mockRejectedValue(
      new Error('Error simulado de base de datos'),
    );

    await expect(service.register(dto)).rejects.toThrow(
      'Error simulado de base de datos',
    );
  });

  // PRUEBA 6: inicio de sesión correcto.
  it('debe generar un JWT con credenciales correctas', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      ...usuario,
      passwordHash,
    });

    jwtMock.signAsync.mockResolvedValue('token-simulado');

    const resultado = await service.login({
      email: dto.email,
      password,
    });

    expect(jwtMock.signAsync).toHaveBeenCalledWith({
      sub: usuario.id,
      email: usuario.email,
      rol: Rol.BODEGUERO,
    });

    expect(resultado).toEqual({
      accessToken: 'token-simulado',
      tokenType: 'Bearer',
      usuario: {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        rol: usuario.rol,
      },
    });

    expect(resultado.usuario).not.toHaveProperty('passwordHash');
  });

  // PRUEBA 7: correo inexistente.
  it('debe rechazar un usuario inexistente', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(null);

    await expect(
      service.login({
        email: dto.email,
        password,
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(jwtMock.signAsync).not.toHaveBeenCalled();
  });

  // PRUEBA 8: contraseña incorrecta.
  it('debe rechazar una contraseña incorrecta', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      ...usuario,
      passwordHash,
    });

    await expect(
      service.login({
        email: dto.email,
        password: 'ContraseñaIncorrecta123',
      }),
    ).rejects.toThrow('Credenciales incorrectas');

    expect(jwtMock.signAsync).not.toHaveBeenCalled();
  });

  // PRUEBA 9: contraseña demasiado extensa durante login.
  it('debe rechazar login con contraseña superior a 72 bytes', async () => {
    await expect(
      service.login({
        email: dto.email,
        password: 'á'.repeat(40),
      }),
    ).rejects.toThrow(UnauthorizedException);

    expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
  });

  // PRUEBA 10: consulta del perfil público.
  it('debe devolver el perfil sin información sensible', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(usuario);

    const resultado = await service.me(1);

    expect(resultado).toEqual(usuario);
    expect(resultado).not.toHaveProperty('passwordHash');

    expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
      select: {
        id: true,
        email: true,
        nombre: true,
        rol: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  });

  // PRUEBA 11: perfil inexistente.
  it('debe rechazar la consulta de un usuario inexistente', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(null);

    await expect(service.me(999)).rejects.toThrow(UnauthorizedException);
  });

  // PRUEBA 12: testing sin administrador configurado.
  it('no debe crear administrador si no existen credenciales configuradas', async () => {
    configMock.get.mockReturnValue(undefined);

    await service.onModuleInit();

    expect(prismaMock.usuario.findUnique).not.toHaveBeenCalled();
    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  // PRUEBA 13: configuración incompleta.
  it('debe rechazar una configuración incompleta del administrador', async () => {
    configMock.get.mockImplementation((key: string) =>
      key === 'ADMIN_EMAIL' ? 'admin@inventario.local' : undefined,
    );

    await expect(service.onModuleInit()).rejects.toThrow(
      'La configuración del administrador está incompleta',
    );
  });

  // PRUEBA 14: contraseña insegura del administrador.
  it('debe rechazar una contraseña administrativa demasiado corta', async () => {
    configMock.get.mockImplementation((key: string) =>
      key === 'ADMIN_EMAIL' ? 'admin@inventario.local' : '123',
    );

    await expect(service.onModuleInit()).rejects.toThrow(
      'La contraseña del administrador no cumple los requisitos',
    );

    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  // PRUEBA 15: creación del administrador inicial.
  it('debe crear el administrador inicial con rol ADMIN', async () => {
    configMock.get.mockImplementation((key: string) =>
      key === 'ADMIN_EMAIL' ? ' ADMIN@inventario.local ' : password,
    );

    prismaMock.usuario.findUnique.mockResolvedValue(null);
    prismaMock.usuario.create.mockResolvedValue({ id: 1 });

    await service.onModuleInit();

    const argumento = prismaMock.usuario.create.mock.calls[0][0];

    expect(argumento.data.email).toBe('admin@inventario.local');
    expect(argumento.data.rol).toBe(Rol.ADMIN);
    expect(argumento.data.passwordHash).not.toBe(password);

    expect(await bcrypt.compare(password, argumento.data.passwordHash)).toBe(
      true,
    );
  });

  // PRUEBA 16: evita duplicar administradores.
  it('no debe duplicar un administrador existente', async () => {
    configMock.get.mockImplementation((key: string) =>
      key === 'ADMIN_EMAIL' ? 'admin@inventario.local' : password,
    );

    prismaMock.usuario.findUnique.mockResolvedValue({
      id: 1,
      rol: Rol.ADMIN,
    });

    await service.onModuleInit();

    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  // PRUEBA 17: evita la elevación automática de privilegios.
  it('no debe convertir automáticamente un BODEGUERO en ADMIN', async () => {
    configMock.get.mockImplementation((key: string) =>
      key === 'ADMIN_EMAIL' ? 'admin@inventario.local' : password,
    );

    prismaMock.usuario.findUnique.mockResolvedValue({
      id: 2,
      rol: Rol.BODEGUERO,
    });

    await expect(service.onModuleInit()).rejects.toThrow(
      'El correo del administrador pertenece a otro rol',
    );

    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });
});
