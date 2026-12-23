import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';

/**
 * Controlador encargado de recibir las solicitudes
 * relacionadas con el estado de la API.
 */
@Controller('health')
export class HealthController {
  /**
   * Inyecta el servicio HealthService para utilizar
   * su lógica sin crear manualmente una instancia.
   */
  constructor(
    private readonly healthService: HealthService,
  ) {}

  /**
   * Endpoint GET /health.
   *
   * Permite comprobar si la API de Inventario
   * Tecnológico se encuentra disponible.
   */
  @Get()
  check() {
    return this.healthService.check();
  }
}