import { Controller, Get, Inject } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { HealthService } from './health.service';

/**
 * Controlador encargado de exponer el endpoint
 * de verificación del Inventario Tecnológico.
 */
@Controller('health')
export class HealthController {
  constructor(
    @Inject(HealthService)
    private readonly healthService: HealthService,
  ) {}

  @Public()
  @Get()

  /**
   * GET /health
   *
   * Verifica el estado de la API y de PostgreSQL.
   */
  @Get()
  async check() {
    return this.healthService.check();
  }
}
