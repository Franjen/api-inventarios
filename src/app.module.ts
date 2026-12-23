import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './health/health.module';

/**
 * Módulo principal de la API de Inventario Tecnológico.
 *
 * Centraliza los módulos que conforman la aplicación.
 */
@Module({
  // Módulos funcionales de la aplicación.
  imports: [HealthModule],

  // Controlador principal.
  controllers: [AppController],

  // Servicio principal.
  providers: [AppService],
})
export class AppModule {}