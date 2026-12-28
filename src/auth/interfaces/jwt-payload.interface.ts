import { Rol } from '../../generated/prisma/enums';

/**
 * Define la información que se almacena dentro
 * del token JWT de autenticación.
 *
 * Nunca debe contener contraseñas ni passwordHash.
 */
export interface JwtPayload {
  // Identificador único del usuario autenticado.
  sub: number;

  // Correo electrónico del usuario.
  email: string;

  // Rol utilizado para controlar los permisos.
  rol: Rol;

  // Fecha de emisión del token en segundos.
  iat?: number;

  // Fecha de expiración del token en segundos.
  exp?: number;
}
