
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';

import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client';

/**
 * Relaciona los errores conocidos de Prisma
 * con los códigos de respuesta HTTP.
 */
const erroresPrisma: Record<
  string,
  { status: number; message: string }
> = {
  // Restricción de valores únicos.
  P2002: {
    status: HttpStatus.CONFLICT,
    message: 'Ya existe un registro con ese valor único',
  },

  // Restricción de claves foráneas.
  P2003: {
    status: HttpStatus.CONFLICT,
    message:
      'Operación no permitida: existen registros relacionados o la referencia no existe',
  },

  // Registro inexistente.
  P2025: {
    status: HttpStatus.NOT_FOUND,
    message: 'Registro no encontrado',
  },

  // Error de la API de transacciones.
  P2028: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    message:
      'No fue posible completar la transacción. Intente nuevamente más tarde',
  },
};

/**
 * Filtro global de excepciones conocidas de Prisma.
 * Evita exponer información interna de la base de datos
 * en las respuestas enviadas al cliente.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter
  implements ExceptionFilter
{
  private readonly logger = new Logger(
    PrismaExceptionFilter.name,
  );

  catch(
    exception: Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ): void {
    const response = host
      .switchToHttp()
      .getResponse<Response>();

    const error = erroresPrisma[exception.code];

    // Registra información diagnóstica de la transacción.
    // Solo se registra una descripción controlada.
    if (exception.code === 'P2028') {
      // Obtiene el detalle del error sin convertir
// objetos desconocidos directamente a texto.
const errorMeta = exception.meta?.error;

const detalle = (
  typeof errorMeta === 'string'
    ? errorMeta
    : exception.message
).toLowerCase();

      let motivo = 'Causa transaccional no identificada';

      if (
        detalle.includes('expired') ||
        detalle.includes('timeout') ||
        detalle.includes('timed out')
      ) {
        motivo = 'Posible tiempo de espera agotado';
      } else if (detalle.includes('closed')) {
        motivo = 'Transacción cerrada';
      } else if (detalle.includes('unable to start')) {
        motivo = 'No se pudo iniciar la transacción';
      } else if (detalle.includes('not found')) {
        motivo = 'Transacción no encontrada';
      }

      this.logger.error(
        `Error Prisma: P2028 | Motivo: ${motivo}`,
      );
    }

    // Maneja los errores que todavía no están clasificados.
    if (!error) {
      this.logger.error(
        `Error Prisma: ${exception.code}`,
      );

      response
        .status(HttpStatus.INTERNAL_SERVER_ERROR)
        .json({
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Error de base de datos',
        });

      return;
    }

    // Devuelve una respuesta controlada al cliente.
    response.status(error.status).json({
      statusCode: error.status,
      message: error.message,
    });
  }
}
