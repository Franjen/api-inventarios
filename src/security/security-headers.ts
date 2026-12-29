import type { INestApplication } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';

/**
 * Configura las cabeceras HTTP de seguridad.
 * Reduce riesgos asociados a navegadores y exposición
 * innecesaria de información del servidor.
 */
export function useSecurityHeaders(app: INestApplication): void {
  // Obtiene la instancia de Express.
  const express = app.getHttpAdapter().getInstance();

  // Evita revelar la tecnología utilizada por el servidor.
  express.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    // Evita la interpretación incorrecta de tipos MIME.
    res.setHeader('X-Content-Type-Options', 'nosniff');

    // Impide cargar la aplicación dentro de un iframe.
    res.setHeader('X-Frame-Options', 'DENY');

    // Evita compartir información innecesaria del referente.
    res.setHeader('Referrer-Policy', 'no-referrer');

    // Restringe el acceso a funciones del dispositivo.
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()',
    );

    // Evita almacenar respuestas sensibles en caché.
    res.setHeader('Cache-Control', 'no-store');

    // Continúa con el procesamiento de la solicitud.
    next();
  });
}
