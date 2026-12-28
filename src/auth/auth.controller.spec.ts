import { Test, TestingModule } from '@nestjs/testing';
import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { Rol } from '../generated/prisma/enums';

/**
 * Pruebas unitarias del controlador de autenticación.
 * Comprueba la comunicación entre controlador y servicio.
 */
describe('AuthController', () => {
  let controller: AuthController;

  // Datos ficticios para las pruebas.
  const dto = {
    nombre: 'Usuario de Bodega',
    email: 'bodeguero@inventario.local',
    password: 'PruebaInventario123*',
  };

  const usuario = {
    id: 1,
    nombre: dto.nombre,
    email: dto.email,
    rol: Rol.BODEGUERO,
  };

  // Simula los métodos del servicio de autenticación.
  const authMock = {
    register: vi.fn(),
    login: vi.fn(),
    me: vi.fn(),
  };

  // Prepara el controlador antes de cada prueba.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authMock,
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  // PRUEBA 1: creación del controlador.
  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  // PRUEBA 2: registro de usuarios.
  it('debe delegar el registro a AuthService', async () => {
    authMock.register.mockResolvedValue(usuario);

    expect(await controller.register(dto)).toEqual(usuario);

    expect(authMock.register).toHaveBeenCalledWith(dto);
  });

  // PRUEBA 3: inicio de sesión.
  it('debe delegar el login a AuthService', async () => {
    const credenciales = {
      email: dto.email,
      password: dto.password,
    };

    const respuesta = {
      accessToken: 'token-simulado',
      tokenType: 'Bearer',
      usuario,
    };

    authMock.login.mockResolvedValue(respuesta);

    expect(await controller.login(credenciales)).toEqual(respuesta);

    expect(authMock.login).toHaveBeenCalledWith(credenciales);
  });

  // PRUEBA 4: consulta del perfil autenticado.
  it('debe consultar el perfil utilizando el identificador del JWT', async () => {
    authMock.me.mockResolvedValue(usuario);

    const payload = {
      sub: usuario.id,
      email: usuario.email,
      rol: Rol.BODEGUERO,
    };

    expect(await controller.me(payload)).toEqual(usuario);

    expect(authMock.me).toHaveBeenCalledWith(usuario.id);
  });

  // PRUEBA 5: propagación de credenciales incorrectas.
  it('debe propagar UnauthorizedException del servicio', async () => {
    authMock.login.mockRejectedValue(
      new UnauthorizedException('Credenciales incorrectas'),
    );

    await expect(
      controller.login({
        email: dto.email,
        password: 'ClaveIncorrecta123',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
