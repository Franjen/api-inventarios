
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
 * Relaciona los códigos de error de Prisma
 * con respuestas HTTP comprensibles para el cliente.
 */
const erroresPrisma: Record<
  string,
  { status: number; message: string }
> = {
  // Violación de una restricción de valor único.
  P2002: {
    status: HttpStatus.CONFLICT,
    message: 'Ya existe un registro con ese valor único',
  },

  // Violación de una relación entre tablas.
  P2003: {
    status: HttpStatus.CONFLICT,
    message:
      'Operación no permitida: existen registros relacionados o la referencia no existe',
  },

  // El registro solicitado no existe.
  P2025: {
    status: HttpStatus.NOT_FOUND,
    message: 'Registro no encontrado',
  },
};

/**
 * Filtro global encargado de interceptar
 * los errores conocidos de Prisma ORM.
 */
@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(
    PrismaExceptionFilter.name,
  );

  catch(
    exception: Prisma.PrismaClientKnownRequestError,
    host: ArgumentsHost,
  ): void {
    // Obtiene la respuesta HTTP de Express.
    const response = host.switchToHttp().getResponse<Response>();

    // Busca el código de error correspondiente.
    const error = erroresPrisma[exception.code];

    // Controla errores de Prisma no contemplados.
    if (!error) {
      // Registra únicamente el código del error.
      this.logger.error(`Error Prisma: ${exception.code}`);

      response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Error de base de datos',
      });

      return;
    }

    // Devuelve una respuesta HTTP controlada.
    response.status(error.status).json({
      statusCode: error.status,
      message: error.message,
    });
  }
}
