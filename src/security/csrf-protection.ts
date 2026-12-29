import type { INestApplication } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';

/**
 * Protege las operaciones que modifican información
 * frente a solicitudes provenientes de sitios no autorizados.
 *
 * La API utiliza JWT mediante Authorization Bearer,
 * no mediante cookies de autenticación.
 */
export function enableCsrfProtection(
  app: INestApplication,
  trustedOrigins: string[],
): void {
  // Métodos HTTP que no deben modificar información.
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);

  app.use((req: Request, res: Response, next: NextFunction) => {
    // Permite las operaciones de lectura.
    if (safeMethods.has(req.method)) {
      return next();
    }

    const origin = req.get('origin');
    const fetchSite = req.get('sec-fetch-site');

    // Construye el origen del servidor.
    const host = req.get('host');
    const ownOrigin = `${req.protocol}://${host}`;

    // Comprueba si el origen está autorizado.
    const trusted =
      origin !== undefined &&
      (origin === ownOrigin || trustedOrigins.includes(origin));

    // Rechaza solicitudes de escritura de orígenes desconocidos.
    if (
      (origin !== undefined && !trusted) ||
      (fetchSite === 'cross-site' && !trusted)
    ) {
      return res.status(403).json({
        statusCode: 403,
        message: 'Origen de solicitud no autorizado',
        error: 'Forbidden',
      });
    }

    // Permite clientes como Flutter móvil, Bruno y PowerShell.
    return next();
  });
}
