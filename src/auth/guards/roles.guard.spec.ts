import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { RolesGuard } from './roles.guard';
import { Rol } from '../../generated/prisma/enums';

/**
 * Pruebas de autorización según el rol del usuario.
 * Comprueba los permisos de ADMIN y BODEGUERO.
 */
describe('RolesGuard', () => {
  let guard: RolesGuard;

  const reflectorMock = {
    getAllAndOverride: vi.fn(),
  };

  // Construye un contexto HTTP con un usuario simulado.
  function crearContexto(rol?: Rol): ExecutionContext {
    return {
      getHandler: vi.fn(),
      getClass: vi.fn(),
      switchToHttp: () => ({
        getRequest: () => ({
          user: rol
            ? {
                sub: 1,
                email: 'usuario@inventario.local',
                rol,
              }
            : undefined,
        }),
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    vi.resetAllMocks();

    guard = new RolesGuard(reflectorMock as unknown as Reflector);
  });

  // PRUEBA 1: rutas sin restricciones de rol.
  it('debe permitir rutas sin roles requeridos', () => {
    reflectorMock.getAllAndOverride.mockReturnValue(undefined);

    expect(guard.canActivate(crearContexto())).toBe(true);
  });

  // PRUEBA 2: lista vacía de roles.
  it('debe permitir rutas con lista vacia de roles', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([]);

    expect(guard.canActivate(crearContexto())).toBe(true);
  });

  // PRUEBA 3: administrador autorizado.
  it('debe permitir operaciones administrativas al ADMIN', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(guard.canActivate(crearContexto(Rol.ADMIN))).toBe(true);
  });

  // PRUEBA 4: bodeguero sin permisos administrativos.
  it('debe rechazar operaciones administrativas al BODEGUERO', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(() => guard.canActivate(crearContexto(Rol.BODEGUERO))).toThrow(
      ForbiddenException,
    );
  });

  // PRUEBA 5: acceso permitido para ambos roles.
  it.each([Rol.ADMIN, Rol.BODEGUERO])(
    'debe permitir operaciones compartidas al rol %s',
    (rol) => {
      reflectorMock.getAllAndOverride.mockReturnValue([
        Rol.ADMIN,
        Rol.BODEGUERO,
      ]);

      expect(guard.canActivate(crearContexto(rol))).toBe(true);
    },
  );

  // PRUEBA 6: ausencia de usuario autenticado.
  it('debe rechazar una ruta restringida sin usuario', () => {
    reflectorMock.getAllAndOverride.mockReturnValue([Rol.ADMIN]);

    expect(() => guard.canActivate(crearContexto())).toThrow(
      ForbiddenException,
    );
  });
});
