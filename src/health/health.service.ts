import {
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

/**
 * Verifica el estado de la API y PostgreSQL.
 */
@Injectable()
export class HealthService {
  // Registra información técnica en la terminal.
  private readonly logger = new Logger(HealthService.name);

  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Comprueba la conexión con Supabase.
   */
  async check() {
    try {
      // Ejecuta una consulta segura de comprobación.
      await this.prisma.$queryRaw`SELECT 1`;

      return {
        status: 'ok',
        service: 'api-inventarios',
        db: 'ok',
        timestamp: new Date().toISOString(),
      };
    } catch (error: unknown) {
      // Registra el tipo y código del error sin mostrar credenciales.
      const detalle = error as {
        name?: string;
        code?: string;
        cause?: { code?: string };
      };

      this.logger.error(
        `Error PostgreSQL: ${detalle?.name ?? 'Desconocido'} | ` +
          `Código: ${detalle?.code ?? detalle?.cause?.code ?? 'No disponible'}`,
      );

      // Protege la información interna de la aplicación.
      throw new ServiceUnavailableException({
        status: 'error',
        service: 'api-inventarios',
        db: 'error',
        timestamp: new Date().toISOString(),
      });
    }
  }
}
