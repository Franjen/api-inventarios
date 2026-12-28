
import { Test, TestingModule } from '@nestjs/testing';

import {
  ConflictException,
  NotFoundException,
} from '@nestjs/common';

import {
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import { MovimientosService } from './movimientos.service';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { TipoMovimiento } from '../generated/prisma/enums';

/**
 * Pruebas unitarias del servicio de movimientos.
 *
 * Comprueban las reglas de negocio, las operaciones
 * transaccionales y el control del stock.
 *
 * Se utiliza Prisma simulado para evitar modificaciones
 * en la base de datos real de Supabase.
 */
describe('MovimientosService', () => {
  let service: MovimientosService;

  // Datos de una entrada de inventario tecnológico.
  const entrada = {
    productoId: 1,
    tipo: TipoMovimiento.ENTRADA,
    cantidad: 10,
    motivo: 'Ingreso de laptops Lenovo',
  };

  // Datos de una salida de inventario tecnológico.
  const salida = {
    productoId: 1,
    tipo: TipoMovimiento.SALIDA,
    cantidad: 5,
    motivo: 'Entrega de laptops Lenovo',
  };

  // Simula un movimiento registrado correctamente.
  const movimiento = {
    id: 1,
    ...entrada,
    createdAt: new Date(),
    producto: {
      id: 1,
      sku: 'LAP-001',
      nombre: 'Laptop Lenovo V15',
      stock: 10,
    },
  };

  // Simula el cliente interno de la transacción.
  const txMock = {
    producto: {
      updateMany: vi.fn(),
      findUnique: vi.fn(),
    },
    movimiento: {
      create: vi.fn(),
    },
  };

  // Simula el cliente principal de Prisma.
  const prismaMock = {
    producto: {
      updateMany: vi.fn(),
    },
    movimiento: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  /**
   * Prepara un entorno independiente antes de cada prueba.
   */
  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          MovimientosService,
          {
            provide: PrismaService,
            useValue: prismaMock,
          },
        ],
      }).compile();

    service = module.get<MovimientosService>(
      MovimientosService,
    );

    // Simula las dos modalidades de transacciones Prisma:
    // transacción interactiva y arreglo de consultas.
    prismaMock.$transaction.mockImplementation(
      async (
        operaciones:
          | ((tx: typeof txMock) => Promise<unknown>)
          | Promise<unknown>[],
      ) => {
        if (typeof operaciones === 'function') {
          return operaciones(txMock);
        }

        return Promise.all(operaciones);
      },
    );

    // Configuración predeterminada de operaciones exitosas.
    txMock.producto.updateMany.mockResolvedValue({
      count: 1,
    });

    txMock.movimiento.create.mockResolvedValue(
      movimiento,
    );

    prismaMock.movimiento.findMany.mockResolvedValue([
      movimiento,
    ]);

    prismaMock.movimiento.count.mockResolvedValue(1);
  });

  // PRUEBA 1: verifica la inyección de dependencias.
  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  // PRUEBA 2: comprueba el incremento atómico del stock.
  it('debe incrementar el stock al registrar una entrada', async () => {
    const resultado = await service.create(entrada);

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledWith({
      where: {
        id: entrada.productoId,
        stock: {
          lte: 2147483647 - entrada.cantidad,
        },
      },
      data: {
        stock: {
          increment: entrada.cantidad,
        },
      },
    });

    expect(
      txMock.movimiento.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: entrada,
      }),
    );

    expect(resultado).toEqual(movimiento);
  });

  // PRUEBA 3: comprueba la disminución atómica del stock.
  it('debe disminuir el stock al registrar una salida', async () => {
    const resultadoSalida = {
      ...movimiento,
      ...salida,
      producto: {
        ...movimiento.producto,
        stock: 5,
      },
    };

    txMock.movimiento.create.mockResolvedValue(
      resultadoSalida,
    );

    const resultado = await service.create(salida);

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledWith({
      where: {
        id: salida.productoId,
        stock: {
          gte: salida.cantidad,
        },
      },
      data: {
        stock: {
          decrement: salida.cantidad,
        },
      },
    });

    expect(
      txMock.movimiento.create,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        data: salida,
      }),
    );

    expect(resultado).toEqual(resultadoSalida);
  });

  // PRUEBA 4: comprueba que el stock puede quedar en cero.
  it('debe permitir una salida de todo el stock disponible', async () => {
    const salidaTotal = {
      ...salida,
      cantidad: 10,
    };

    txMock.movimiento.create.mockResolvedValue({
      ...movimiento,
      ...salidaTotal,
      producto: {
        ...movimiento.producto,
        stock: 0,
      },
    });

    const resultado = await service.create(salidaTotal);

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledWith({
      where: {
        id: 1,
        stock: {
          gte: 10,
        },
      },
      data: {
        stock: {
          decrement: 10,
        },
      },
    });

    expect(resultado.producto.stock).toBe(0);
  });

  // PRUEBA 5: producto inexistente durante una entrada.
  it('debe rechazar una entrada de un producto inexistente', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        ...entrada,
        productoId: 999,
      }),
    ).rejects.toThrow(NotFoundException);

    expect(
      txMock.producto.findUnique,
    ).toHaveBeenCalledWith({
      where: { id: 999 },
      select: { id: true },
    });

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 6: producto inexistente durante una salida.
  it('debe rechazar una salida de un producto inexistente', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue(null);

    await expect(
      service.create({
        ...salida,
        productoId: 999,
      }),
    ).rejects.toThrow(NotFoundException);

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 7: evita registrar salidas sin stock suficiente.
  it('debe rechazar una salida por stock insuficiente', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue({
      id: 1,
    });

    await expect(
      service.create(salida),
    ).rejects.toThrow(
      new ConflictException(
        'Stock insuficiente para realizar la salida',
      ),
    );

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 8: evita superar el máximo entero de PostgreSQL.
  it('debe rechazar una entrada que supere el stock maximo', async () => {
    txMock.producto.updateMany.mockResolvedValue({
      count: 0,
    });

    txMock.producto.findUnique.mockResolvedValue({
      id: 1,
    });

    await expect(
      service.create(entrada),
    ).rejects.toThrow(
      new ConflictException(
        'La entrada supera el stock máximo permitido',
      ),
    );

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 9: garantiza el uso del cliente transaccional.
  it('debe utilizar exclusivamente el cliente tx para escribir', async () => {
    await service.create(entrada);

    expect(
      prismaMock.$transaction,
    ).toHaveBeenCalledTimes(1);

    expect(
      prismaMock.$transaction,
    ).toHaveBeenCalledWith(expect.any(Function));

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledTimes(1);

    expect(
      txMock.movimiento.create,
    ).toHaveBeenCalledTimes(1);

    expect(
      prismaMock.producto.updateMany,
    ).not.toHaveBeenCalled();

    expect(
      prismaMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 10: verifica el orden de las operaciones.
  it('debe actualizar el stock antes de registrar el movimiento', async () => {
    await service.create(entrada);

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledBefore(
      txMock.movimiento.create,
    );
  });

  // PRUEBA 11: verifica la propagación de errores.
  // El rollback real se comprobará posteriormente
  // mediante una prueba de integración con PostgreSQL.
  it('debe propagar un error al registrar el movimiento', async () => {
    txMock.movimiento.create.mockRejectedValue(
      new Error('Error simulado de movimiento'),
    );

    await expect(
      service.create(entrada),
    ).rejects.toThrow(
      'Error simulado de movimiento',
    );

    expect(
      txMock.producto.updateMany,
    ).toHaveBeenCalledTimes(1);

    expect(
      txMock.movimiento.create,
    ).toHaveBeenCalledTimes(1);
  });

  // PRUEBA 12: evita registrar un movimiento si falla el stock.
  it('debe propagar un error al actualizar el stock', async () => {
    txMock.producto.updateMany.mockRejectedValue(
      new Error('Error simulado de stock'),
    );

    await expect(
      service.create(entrada),
    ).rejects.toThrow(
      'Error simulado de stock',
    );

    expect(
      txMock.movimiento.create,
    ).not.toHaveBeenCalled();
  });

  // PRUEBA 13: verifica el listado paginado.
  it('debe listar movimientos con paginacion', async () => {
    const resultado = await service.findAll({
      page: 1,
      limit: 10,
    });

    expect(resultado).toEqual({
      data: [movimiento],
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    });

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
        skip: 0,
        take: 10,
        orderBy: [
          { createdAt: 'desc' },
          { id: 'desc' },
        ],
      }),
    );
  });

  // PRUEBA 14: comprueba el cálculo de páginas.
  it('debe calcular correctamente la segunda pagina', async () => {
    prismaMock.movimiento.count.mockResolvedValue(5);

    const resultado = await service.findAll({
      page: 2,
      limit: 2,
    });

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 2,
        take: 2,
      }),
    );

    expect(resultado.meta.totalPages).toBe(3);
  });

  // PRUEBA 15: comprueba el filtro por producto.
  it('debe filtrar movimientos por producto', async () => {
    await service.findAll({
      page: 1,
      limit: 10,
      productoId: 1,
    });

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          productoId: 1,
        },
      }),
    );

    expect(
      prismaMock.movimiento.count,
    ).toHaveBeenCalledWith({
      where: {
        productoId: 1,
      },
    });
  });

  // PRUEBA 16: comprueba el filtro por tipo.
  it('debe filtrar movimientos por tipo', async () => {
    await service.findAll({
      page: 1,
      limit: 10,
      tipo: TipoMovimiento.SALIDA,
    });

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          tipo: TipoMovimiento.SALIDA,
        },
      }),
    );
  });

  // PRUEBA 17: comprueba la combinación de filtros.
  it('debe combinar filtros de producto y tipo', async () => {
    await service.findAll({
      page: 1,
      limit: 10,
      productoId: 1,
      tipo: TipoMovimiento.ENTRADA,
    });

    const where = {
      productoId: 1,
      tipo: TipoMovimiento.ENTRADA,
    };

    expect(
      prismaMock.movimiento.findMany,
    ).toHaveBeenCalledWith(
      expect.objectContaining({ where }),
    );

    expect(
      prismaMock.movimiento.count,
    ).toHaveBeenCalledWith({ where });
  });

  // PRUEBA 18: verifica la consistencia de las consultas.
  it('debe utilizar el aislamiento RepeatableRead', async () => {
    await service.findAll({
      page: 1,
      limit: 10,
    });

    expect(
      prismaMock.$transaction,
    ).toHaveBeenCalledWith(
      expect.any(Array),
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  });

  // PRUEBA 19: consulta un movimiento existente.
  it('debe encontrar un movimiento por ID', async () => {
    prismaMock.movimiento.findUnique.mockResolvedValue(
      movimiento,
    );

    expect(
      await service.findOne(1),
    ).toEqual(movimiento);

    expect(
      prismaMock.movimiento.findUnique,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
      }),
    );
  });

  // PRUEBA 20: comprueba el error de movimiento inexistente.
  it('debe rechazar la consulta de un movimiento inexistente', async () => {
    prismaMock.movimiento.findUnique.mockResolvedValue(
      null,
    );

    await expect(
      service.findOne(999),
    ).rejects.toThrow(NotFoundException);
  });
});
