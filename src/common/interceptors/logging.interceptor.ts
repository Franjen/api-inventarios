import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';

import { performance } from 'node:perf_hooks';

import type { Request, Response } from 'express';

import { Observable } from 'rxjs';

/**
 * Interceptor encargado de registrar las solicitudes
 * HTTP realizadas a la API de Inventario Tecnológico.
 *
 * Permite supervisar el funcionamiento y rendimiento
 * de los endpoints en desarrollo y producción.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  // Crea un registrador específico para solicitudes HTTP.
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    // Obtiene el contexto HTTP de la solicitud.
    const http = context.switchToHttp();

    // Obtiene la solicitud y la respuesta de Express.
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    // Registra el momento inicial con un reloj monotónico.
    const inicio = performance.now();

    // Obtiene el método y la ruta sin parámetros de consulta.
    const metodo = request.method;
    const ruta = request.path;

    // Registra la solicitud cuando finaliza la respuesta.
    // Esto permite obtener el código HTTP definitivo.
    response.once('finish', () => {
      const duracion = performance.now() - inicio;

      const mensaje =
        `${metodo} ${ruta} ` +
        `${response.statusCode} ${duracion.toFixed(2)} ms`;

      // Clasifica el registro según el código HTTP.
      if (response.statusCode >= 500) {
        this.logger.error(mensaje);
      } else if (response.statusCode >= 400) {
        this.logger.warn(mensaje);
      } else {
        this.logger.log(mensaje);
      }
    });

    // Continúa con la ejecución normal del endpoint.
    return next.handle();
  }
}
