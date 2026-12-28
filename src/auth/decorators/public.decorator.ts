import { SetMetadata } from '@nestjs/common';

/**
 * Identifica las rutas que no necesitan autenticación.
 */
export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Permite acceder a una ruta sin presentar un token JWT.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
