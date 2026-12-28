
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { QueryMovimientoDto } from './query-movimiento.dto';
import { TipoMovimiento } from '../../generated/prisma/enums';

/**
 * Pruebas unitarias del DTO de consulta de movimientos.
 *
 * Comprueban la paginación, los filtros y la
 * transformación de parámetros HTTP.
 */
describe('QueryMovimientoDto', () => {
  // Convierte los parámetros y ejecuta las validaciones.
  async function validar(datos: Record<string, unknown>) {
    const dto = plainToInstance(
      QueryMovimientoDto,
      datos,
    );

    return validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
  }

  // Comprueba la paginación predeterminada.
  it('debe establecer los valores predeterminados', async () => {
    const dto = plainToInstance(
      QueryMovimientoDto,
      {},
    );

    expect(dto.page).toBe(1);
    expect(dto.limit).toBe(10);
    expect(await validate(dto)).toHaveLength(0);
  });

  // Comprueba la conversión de parámetros HTTP.
  it('debe transformar parametros numericos', async () => {
    const dto = plainToInstance(
      QueryMovimientoDto,
      {
        page: '2',
        limit: '20',
        productoId: '5',
      },
    );

    expect(dto.page).toBe(2);
    expect(dto.limit).toBe(20);
    expect(dto.productoId).toBe(5);
    expect(await validate(dto)).toHaveLength(0);
  });

  // Comprueba el filtro de entradas.
  it('debe aceptar el filtro ENTRADA', async () => {
    expect(
      await validar({
        tipo: TipoMovimiento.ENTRADA,
      }),
    ).toHaveLength(0);
  });

  // Comprueba el filtro de salidas.
  it('debe aceptar el filtro SALIDA', async () => {
    expect(
      await validar({
        tipo: TipoMovimiento.SALIDA,
      }),
    ).toHaveLength(0);
  });

  // Comprueba los filtros combinados.
  it('debe aceptar filtros y paginacion combinados', async () => {
    expect(
      await validar({
        page: '2',
        limit: '10',
        productoId: '1',
        tipo: TipoMovimiento.SALIDA,
      }),
    ).toHaveLength(0);
  });

  // Rechaza páginas incorrectas.
  it.each(['0', '-1', '1.5', 'abc', '1000001'])(
    'debe rechazar pagina invalida: %s',
    async (page) => {
      const errores = await validar({ page });

      expect(
        errores.some(
          (error) => error.property === 'page',
        ),
      ).toBe(true);
    },
  );

  // Rechaza límites incorrectos.
  it.each(['0', '-1', '101', '2.5', 'abc'])(
    'debe rechazar limite invalido: %s',
    async (limit) => {
      const errores = await validar({ limit });

      expect(
        errores.some(
          (error) => error.property === 'limit',
        ),
      ).toBe(true);
    },
  );

  // Comprueba el máximo de registros por página.
  it('debe aceptar un limite de 100 registros', async () => {
    expect(
      await validar({ limit: '100' }),
    ).toHaveLength(0);
  });

  // Rechaza identificadores incorrectos.
  it.each(['0', '-1', '1.5', 'abc', '2147483648'])(
    'debe rechazar productoId invalido: %s',
    async (productoId) => {
      const errores = await validar({
        productoId,
      });

      expect(
        errores.some(
          (error) => error.property === 'productoId',
        ),
      ).toBe(true);
    },
  );

  // Rechaza tipos de movimiento incorrectos.
  it.each(['COMPRA', 'VENTA', 'salida'])(
    'debe rechazar tipo invalido: %s',
    async (tipo) => {
      const errores = await validar({ tipo });

      expect(
        errores.some(
          (error) => error.property === 'tipo',
        ),
      ).toBe(true);
    },
  );

  // Impide utilizar filtros no autorizados.
  it('debe rechazar parametros desconocidos', async () => {
    const errores = await validar({
      desconocido: 'valor',
    });

    expect(
      errores.some(
        (error) => error.property === 'desconocido',
      ),
    ).toBe(true);
  });
});
