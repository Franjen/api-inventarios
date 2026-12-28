import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';

import { Rol } from '../../src/generated/prisma/enums';

/**
 * Genera un token JWT válido para las pruebas E2E.
 *
 * Permite comprobar los permisos sin utilizar
 * usuarios reales almacenados en Supabase.
 */
export function generarToken(
  app: INestApplication,
  rol: Rol = Rol.ADMIN,
): string {
  const jwtService = app.get(JwtService);

  return jwtService.sign({
    sub: rol === Rol.ADMIN ? 1 : 2,

    email:
      rol === Rol.ADMIN
        ? 'admin@inventario.local'
        : 'bodeguero@inventario.local',

    rol,
  });
}

/**
 * Construye una petición HTTP autenticada.
 *
 * Por defecto utiliza el rol ADMIN para ejecutar
 * las operaciones CRUD de categorías y productos.
 */
export function peticionAutenticada(
  app: INestApplication,
  rol: Rol = Rol.ADMIN,
) {
  const token = generarToken(app, rol);

  return request
    .agent(app.getHttpServer())
    .set('Authorization', `Bearer ${token}`);
}
