import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';

import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import type { JwtPayload } from '../interfaces/jwt-payload.interface';
import { Rol } from '../../generated/prisma/enums';

/**
 * Protege las rutas mediante tokens JWT.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(JwtService)
    private readonly jwtService: JwtService,

    @Inject(Reflector)
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Comprueba si la ruta está marcada como pública.
    const esPublica = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (esPublica) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: JwtPayload }>();

    const token = this.extraerToken(request);

    if (!token) {
      throw new UnauthorizedException('Token de autenticación requerido');
    }

    try {
      // Comprueba la firma, expiración y estructura del JWT.
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token, {
        algorithms: ['HS256'],
      });

      if (
        !Number.isInteger(payload.sub) ||
        payload.sub <= 0 ||
        typeof payload.email !== 'string' ||
        typeof payload.exp !== 'number' ||
        !Object.values(Rol).includes(payload.rol)
      ) {
        throw new Error('Payload inválido');
      }

      // Permite que CurrentUser y RolesGuard accedan al usuario.
      request.user = payload;
    } catch {
      throw new UnauthorizedException('Token inválido o expirado');
    }

    return true;
  }

  /**
   * Extrae el token del encabezado Authorization.
   */
  private extraerToken(request: Request): string | undefined {
    const authorization = request.headers.authorization;

    if (!authorization) {
      return undefined;
    }

    const partes = authorization.trim().split(/\s+/);

    if (partes.length !== 2) {
      return undefined;
    }

    const [tipo, token] = partes;

    return tipo.toLowerCase() === 'bearer' ? token : undefined;
  }
}
