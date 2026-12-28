import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

/**
 * Módulo encargado de agrupar las funcionalidades
 * de verificación del estado de la API.
 */
@Module({
  // Controladores que reciben las peticiones HTTP.
  controllers: [HealthController],

  // Servicios disponibles mediante inyección de dependencias.
  providers: [HealthService],
})
export class HealthModule {}
