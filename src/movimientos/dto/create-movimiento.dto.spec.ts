
import { describe, expect, it } from 'vitest';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { CreateMovimientoDto } from './create-movimiento.dto';
import { TipoMovimiento } from '../../generated/prisma/enums';

/**
 * Pruebas unitarias del DTO de creación de movimientos.
 *
 * Verifican que los datos sean válidos antes de
 * ejecutar las operaciones sobre PostgreSQL.
 */
describe('CreateMovimientoDto', () => {
  // Datos válidos de referencia.
  const datosValidos = {
    productoId: 1,
    tipo: TipoMovimiento.ENTRADA,
    cantidad: 10,
    motivo: 'Ingreso de laptops Lenovo',
  };

  // Convierte los datos y aplica las validaciones.
  async function validar(datos: Record<string, unknown>) {
    const dto = plainToInstance(
      CreateMovimientoDto,
      datos,
    );

    return validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });
  }

  // Comprueba una entrada válida.
  it('debe aceptar una entrada valida', async () => {
    expect(await validar(datosValidos)).toHaveLength(0);
  });

  // Comprueba una salida válida.
  it('debe aceptar una salida valida', async () => {
    const errores = await validar({
      ...datosValidos,
      tipo: TipoMovimiento.SALIDA,
    });

    expect(errores).toHaveLength(0);
  });

  // Comprueba que el motivo sea opcional.
  it('debe aceptar un movimiento sin motivo', async () => {
    const errores = await validar({
      productoId: 1,
      tipo: TipoMovimiento.ENTRADA,
      cantidad: 10,
    });

    expect(errores).toHaveLength(0);
  });

  // Rechaza identificadores incorrectos.
  it.each([0, -1, 1.5, 'abc', '1', 2147483648])(
    'debe rechazar productoId invalido: %s',
    async (productoId) => {
      const errores = await validar({
        ...datosValidos,
        productoId,
      });

      expect(
        errores.some(
          (error) => error.property === 'productoId',
        ),
      ).toBe(true);
    },
  );

  // Rechaza cantidades incorrectas.
  it.each([0, -5, 2.5, '10', 'abc', 2147483648])(
    'debe rechazar cantidad invalida: %s',
    async (cantidad) => {
      const errores = await validar({
        ...datosValidos,
        cantidad,
      });

      expect(
        errores.some(
          (error) => error.property === 'cantidad',
        ),
      ).toBe(true);
    },
  );

  // Comprueba los valores permitidos del enum.
  it.each(['COMPRA', 'VENTA', 'entrada', '', 1])(
    'debe rechazar tipo invalido: %s',
    async (tipo) => {
      const errores = await validar({
        ...datosValidos,
        tipo,
      });

      expect(
        errores.some(
          (error) => error.property === 'tipo',
        ),
      ).toBe(true);
    },
  );

  // Comprueba la longitud máxima del motivo.
  it('debe rechazar un motivo superior a 255 caracteres', async () => {
    const errores = await validar({
      ...datosValidos,
      motivo: 'A'.repeat(256),
    });

    expect(
      errores.some(
        (error) => error.property === 'motivo',
      ),
    ).toBe(true);
  });

  // Comprueba que el motivo sea una cadena.
  it('debe rechazar un motivo numerico', async () => {
    const errores = await validar({
      ...datosValidos,
      motivo: 123,
    });

    expect(
      errores.some(
        (error) => error.property === 'motivo',
      ),
    ).toBe(true);
  });

  // Comprueba la transformación del texto.
  it('debe eliminar espacios externos del motivo', () => {
    const dto = plainToInstance(
      CreateMovimientoDto,
      {
        ...datosValidos,
        motivo: '  Ingreso de monitores  ',
      },
    );

    expect(dto.motivo).toBe('Ingreso de monitores');
  });

  // Impide enviar propiedades no autorizadas.
  it('debe rechazar el campo stock', async () => {
    const errores = await validar({
      ...datosValidos,
      stock: 500,
    });

    expect(
      errores.some(
        (error) => error.property === 'stock',
      ),
    ).toBe(true);
  });

  // Comprueba los campos obligatorios.
  it('debe rechazar un objeto vacio', async () => {
    const errores = await validar({});

    expect(
      errores.map((error) => error.property),
    ).toEqual(
      expect.arrayContaining([
        'productoId',
        'tipo',
        'cantidad',
      ]),
    );
  });
});
