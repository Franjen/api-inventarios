import { Injectable } from '@nestjs/common';

/**
 * Servicio encargado de verificar el estado
 * de la API de Inventario Tecnológico.
 */
@Injectable()
export class HealthService {
  /**
   * Devuelve información básica sobre el estado de la API.
   *
   * En una tarea posterior se incorporará la verificación
   * de la conexión con PostgreSQL mediante Prisma.
   */
  check() {
    return {
      status: 'ok',
      service: 'api-inventarios',
    };
  }
}