import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { JwtAuthGuard } from './jwt-auth.guard';
import { Rol } from '../../generated/prisma/enums';
import type { JwtPayload } from '../interfaces/jwt-payload.interface';

/**
 * Comprueba la autenticación mediante tokens JWT.
 * Utiliza un servicio JWT real con una clave ficticia.
 */
describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: JwtService;

  const reflectorMock = {
    getAllAndOverride: vi.fn(),
  };

  const payload = {
    sub: 1,
    email: 'admin@inventario.local',
    rol: Rol.ADMIN,
  };

  /**
   * Construye una petición HTTP simulada.
   */
  function crearContexto(authorization?: string) {
    const request: {
      headers: { authorization?: string };
      user?: JwtPayload;
    } = {
      headers: { authorization },
    };

    const context = {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;

    return { context, request };
  }

  beforeEach(() => {
    vi.resetAllMocks();

    jwtService = new JwtService({
      secret: 'clave-ficticia-exclusiva-para-testing-jwt',
      signOptions: {
        algorithm: 'HS256',
        expiresIn: 3600,
      },
    });

    guard = new JwtAuthGuard(jwtService, reflectorMock as unknown as Reflector);

    reflectorMock.getAllAndOverride.mockReturnValue(false);
  });

  // PRUEBA 1: rutas públicas.
  it('debe permitir rutas publicas sin token', async () => {
    reflectorMock.getAllAndOverride.mockReturnValue(true);

    const { context } = crearContexto();

    expect(await guard.canActivate(context)).toBe(true);
  });

  // PRUEBA 2: token válido.
  it('debe aceptar un JWT valido y asignar el usuario', async () => {
    const token = await jwtService.signAsync(payload);

    const { context, request } = crearContexto(`Bearer ${token}`);

    expect(await guard.canActivate(context)).toBe(true);

    expect(request.user).toMatchObject(payload);
  });

  // PRUEBA 3: ausencia de token.
  it('debe rechazar peticiones sin token', async () => {
    const { context } = crearContexto();

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  // PRUEBA 4: encabezados incorrectos.
  it.each(['Basic abc123', 'Bearer', 'Bearer abc extra', ''])(
    'debe rechazar encabezado invalido: %s',
    async (header) => {
      const { context } = crearContexto(header);

      await expect(guard.canActivate(context)).rejects.toThrow(
        UnauthorizedException,
      );
    },
  );

  // PRUEBA 5: firma manipulada.
  it('debe rechazar un token manipulado', async () => {
    const token = await jwtService.signAsync(payload);

    const partes = token.split('.');
    const firma = partes[2];

    partes[2] = (firma[0] === 'A' ? 'B' : 'A') + firma.substring(1);

    const { context } = crearContexto(`Bearer ${partes.join('.')}`);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  // PRUEBA 6: token expirado.
  it('debe rechazar un token expirado', async () => {
    const token = await jwtService.signAsync(payload, {
      expiresIn: -10,
    });

    const { context } = crearContexto(`Bearer ${token}`);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  // PRUEBA 7: rol inválido dentro del JWT.
  it('debe rechazar un token con rol desconocido', async () => {
    const token = await jwtService.signAsync({
      ...payload,
      rol: 'SUPERADMIN',
    });

    const { context } = crearContexto(`Bearer ${token}`);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  // PRUEBA 8: identificador inválido.
  it('debe rechazar un token con identificador invalido', async () => {
    const token = await jwtService.signAsync({
      ...payload,
      sub: 0,
    });

    const { context } = crearContexto(`Bearer ${token}`);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  // PRUEBA 9: token firmado con otra clave.
  it('debe rechazar un token firmado con otra clave', async () => {
    const otroJwt = new JwtService({
      secret: 'otra-clave-ficticia-de-testing',
      signOptions: { expiresIn: 3600 },
    });

    const token = await otroJwt.signAsync(payload);

    const { context } = crearContexto(`Bearer ${token}`);

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
