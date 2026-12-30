import { CallHandler, ExecutionContext, Logger } from '@nestjs/common';

import { EventEmitter } from 'node:events';

import { firstValueFrom, of, throwError } from 'rxjs';
import type { Mock, MockInstance } from 'vitest';

import { LoggingInterceptor } from './logging.interceptor';

/**
 * Pruebas unitarias del interceptor HTTP.
 *
 * Verifican los registros, tiempos de ejecución,
 * niveles de severidad y protección de datos sensibles.
 */
describe('LoggingInterceptor', () => {
  let interceptor: LoggingInterceptor;

  // Simula una respuesta HTTP de Express.
  let respuesta: EventEmitter & { statusCode: number };

  let contexto: ExecutionContext;
  let siguiente: CallHandler;

  // Referencias tipadas a los métodos simulados del Logger.
  let logSpy: MockInstance<Logger['log']>;
  let warnSpy: MockInstance<Logger['warn']>;
  let errorSpy: MockInstance<Logger['error']>;

  // Simula el manejador HTTP conservando su firma original.
  let handleMock: Mock<CallHandler['handle']>;

  beforeEach(() => {
    interceptor = new LoggingInterceptor();

    respuesta = Object.assign(new EventEmitter(), {
      statusCode: 200,
    });

    // Simula una solicitud con información sensible ficticia.
    contexto = {
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          path: '/health',
          originalUrl: '/health?token=TOKEN_FICTICIO',
          headers: {
            authorization: 'Bearer TOKEN_FICTICIO',
          },
          body: {
            password: 'PASSWORD_FICTICIO',
          },
        }),
        getResponse: () => respuesta,
      }),
    } as unknown as ExecutionContext;

    // Crea una referencia independiente al manejador simulado.
    handleMock = vi.fn(() => of({ status: 'ok' }));

    siguiente = {
      handle: handleMock,
    };

    // Evita imprimir logs durante las pruebas.
    // Conserva las referencias a los spies para evitar
    // advertencias de métodos sin contexto.
    logSpy = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});

    warnSpy = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

    errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // 1. Verifica la creación del interceptor.
  it('debe crear el interceptor', () => {
    expect(interceptor).toBeDefined();
  });

  // 2. Comprueba que continúa la ejecución del endpoint.
  it('debe ejecutar el siguiente manejador', async () => {
    await firstValueFrom(interceptor.intercept(contexto, siguiente));

    expect(handleMock).toHaveBeenCalledTimes(1);
  });

  // 3. Comprueba que conserva la respuesta original.
  it('debe conservar la respuesta original', async () => {
    const resultado = await firstValueFrom(
      interceptor.intercept(contexto, siguiente),
    );

    expect(resultado).toEqual({ status: 'ok' });
  });

  // 4. Verifica el registro de solicitudes exitosas.
  it('debe registrar una respuesta HTTP 200', () => {
    interceptor.intercept(contexto, siguiente);

    respuesta.emit('finish');

    expect(logSpy).toHaveBeenCalledWith(
      expect.stringMatching(/^GET \/health 200 \d+\.\d{2} ms$/),
    );
  });

  // 5. Verifica el registro de recursos creados.
  it('debe registrar una respuesta HTTP 201', () => {
    respuesta.statusCode = 201;

    interceptor.intercept(contexto, siguiente);
    respuesta.emit('finish');

    expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('201'));
  });

  // 6 al 10. Verifica errores HTTP del cliente.
  it.each([400, 401, 403, 404, 409])(
    'debe registrar HTTP %i como advertencia',
    (codigo) => {
      respuesta.statusCode = codigo;

      interceptor.intercept(contexto, siguiente);
      respuesta.emit('finish');

      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining(` ${codigo} `),
      );
    },
  );

  // 11 al 13. Verifica errores del servidor.
  it.each([500, 502, 503])('debe registrar HTTP %i como error', (codigo) => {
    respuesta.statusCode = codigo;

    interceptor.intercept(contexto, siguiente);
    respuesta.emit('finish');

    expect(errorSpy).toHaveBeenCalledWith(
      expect.stringContaining(` ${codigo} `),
    );
  });

  // 14. Comprueba que no registra antes de finalizar.
  it('no debe registrar antes de finalizar la respuesta', () => {
    interceptor.intercept(contexto, siguiente);

    expect(logSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });

  // 15. Comprueba que utiliza el código HTTP definitivo.
  it('debe registrar el estado HTTP definitivo', () => {
    interceptor.intercept(contexto, siguiente);

    respuesta.statusCode = 404;
    respuesta.emit('finish');

    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining(' 404 '));

    expect(logSpy).not.toHaveBeenCalled();
  });

  // 16. Evita registrar una solicitud más de una vez.
  it('debe registrar la respuesta una sola vez', () => {
    interceptor.intercept(contexto, siguiente);

    respuesta.emit('finish');
    respuesta.emit('finish');

    expect(logSpy).toHaveBeenCalledTimes(1);
  });

  // 17. Comprueba que no registra parámetros de consulta.
  it('no debe registrar parametros de consulta', () => {
    interceptor.intercept(contexto, siguiente);
    respuesta.emit('finish');

    expect(logSpy).toHaveBeenCalledWith(expect.not.stringContaining('?token='));
  });

  // 18. Comprueba que no registra tokens.
  it('no debe registrar tokens de autenticacion', () => {
    interceptor.intercept(contexto, siguiente);
    respuesta.emit('finish');

    expect(logSpy).toHaveBeenCalledWith(
      expect.not.stringContaining('TOKEN_FICTICIO'),
    );
  });

  // 19. Comprueba que no registra contraseñas.
  it('no debe registrar contrasenas', () => {
    interceptor.intercept(contexto, siguiente);
    respuesta.emit('finish');

    expect(logSpy).toHaveBeenCalledWith(
      expect.not.stringContaining('PASSWORD_FICTICIO'),
    );
  });

  // 20. Verifica que la duración sea válida.
  it('debe registrar una duracion no negativa', () => {
    interceptor.intercept(contexto, siguiente);
    respuesta.emit('finish');

    const llamadas = logSpy.mock.calls;

    const mensaje = String(llamadas[0][0]);

    const coincidencia = mensaje.match(/(\d+\.\d{2}) ms$/);

    expect(coincidencia).not.toBeNull();
    expect(Number(coincidencia?.[1])).toBeGreaterThanOrEqual(0);
  });

  // 21. Verifica que no oculta errores del endpoint.
  it('debe conservar los errores del manejador', async () => {
    siguiente = {
      handle: vi.fn(() => throwError(() => new Error('Error simulado'))),
    };

    await expect(
      firstValueFrom(interceptor.intercept(contexto, siguiente)),
    ).rejects.toThrow('Error simulado');
  });
});
