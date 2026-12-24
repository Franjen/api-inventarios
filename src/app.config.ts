
import {
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';

import { PrismaExceptionFilter } from './prisma-exception/prisma-exception.filter';

/**
 * Configuración compartida entre la aplicación
 * principal y las pruebas de extremo a extremo.
 */
export function configurarApp(app: INestApplication): void {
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
