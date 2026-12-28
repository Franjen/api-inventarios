import { SetMetadata } from '@nestjs/common';
import { Rol } from '../../generated/prisma/enums';

/**
 * Clave utilizada para identificar los roles requeridos.
 */
export const ROLES_KEY = 'roles';

/**
 * Restringe el acceso a determinados roles.
 *
 * Ejemplo: @Roles(Rol.ADMIN)
 */
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
