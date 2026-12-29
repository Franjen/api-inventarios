import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import compression from 'compression';

import { PrismaExceptionFilter } from './prisma-exception/prisma-exception.filter';

import { useSecurityHeaders } from './security/security-headers';
import { enableCsrfProtection } from './security/csrf-protection';

/**
 * Configuración compartida entre la aplicación
 * principal y las pruebas de extremo a extremo.
 */
export function configurarApp(app: INestApplication): void {
  // Obtiene el servicio de configuración.
  const config = app.get(ConfigService);

  // Obtiene los orígenes autorizados desde las variables de entorno.
  const trustedOrigins = config
    .get<string>('CORS_ORIGIN', '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  // Obtiene la instancia de Express.
  const express = app.getHttpAdapter().getInstance();

  // Confía en un proxy cuando se habilita expresamente.
  // Se utilizará en Render después de verificar su infraestructura.
  express.set(
    'trust proxy',
    config.get<string>('TRUST_PROXY') === '1' ? 1 : false,
  );

  // Aplica las cabeceras HTTP de seguridad.
  useSecurityHeaders(app);

  // Habilita la compresión de las respuestas HTTP.
  app.use(compression());

  // Protege las operaciones de escritura contra orígenes no autorizados.
  enableCsrfProtection(app, trustedOrigins);

  // Configura los orígenes permitidos mediante CORS.
  app.enableCors({
    origin: trustedOrigins,
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: false,
  });

  // Configura las validaciones globales de los DTO.
  app.useGlobalPipes(
    new ValidationPipe({
      // Permite únicamente propiedades definidas en los DTO.
      whitelist: true,

      // Rechaza propiedades desconocidas.
      forbidNonWhitelisted: true,

      // Transforma los datos recibidos.
      transform: true,
    }),
  );

  // Registra el filtro global de errores de Prisma.
  app.useGlobalFilters(new PrismaExceptionFilter());
}
