
import { Test, TestingModule } from '@nestjs/testing';

import {
  BadRequestException,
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

import { MovimientosController } from './movimientos.controller';
import { MovimientosService } from './movimientos.service';
import { TipoMovimiento } from '../generated/prisma/enums';

/**
 * Pruebas unitarias del controlador de movimientos.
 *
 * Se utiliza un servicio simulado para comprobar
 * el comportamiento sin modificar Supabase.
 */
describe('MovimientosController', () => {
  let controller: MovimientosController;

  // Datos utilizados para registrar una entrada.
  const dto = {
    productoId: 1,
    tipo: TipoMovimiento.ENTRADA,
    cantidad: 10,
    motivo: 'Ingreso de laptops Lenovo',
  };

  // Simula un movimiento registrado correctamente.
  const movimiento = {
    id: 1,
    ...dto,
    createdAt: new Date(),
    producto: {
      id: 1,
      sku: 'LAP-001',
      nombre: 'Laptop Lenovo V15',
      stock: 10,
    },
  };

  // Simula los métodos del servicio.
  const serviceMock = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
  };

  // Prepara un entorno independiente para cada prueba.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        controllers: [MovimientosController],
        providers: [
          {
            provide: MovimientosService,
            useValue: serviceMock,
          },
        ],
      }).compile();

    controller = module.get<MovimientosController>(
      MovimientosController,
    );
  });

  // Prueba 1: verifica el registro de una entrada.
  it('debe registrar una entrada de inventario', async () => {
    serviceMock.create.mockResolvedValue(movimiento);

    expect(await controller.create(dto)).toEqual(movimiento);

    expect(serviceMock.create).toHaveBeenCalledWith(dto);
    expect(serviceMock.create).toHaveBeenCalledTimes(1);
  });

  // Prueba 2: verifica el registro de una salida.
  it('debe registrar una salida de inventario', async () => {
    const salida = {
      ...dto,
      tipo: TipoMovimiento.SALIDA,
      cantidad: 5,
      motivo: 'Entrega de laptops',
    };

    const resultado = {
      ...movimiento,
      ...salida,
      producto: {
        ...movimiento.producto,
        stock: 5,
      },
    };

    serviceMock.create.mockResolvedValue(resultado);

    expect(await controller.create(salida)).toEqual(resultado);

    expect(serviceMock.create).toHaveBeenCalledWith(salida);
  });

  // Prueba 3: verifica el conflicto por stock insuficiente.
  it('debe propagar el error de stock insuficiente', async () => {
    serviceMock.create.mockRejectedValue(
      new ConflictException('Stock insuficiente'),
    );

    await expect(
      controller.create({
        ...dto,
        tipo: TipoMovimiento.SALIDA,
      }),
    ).rejects.toThrow(ConflictException);
  });

  // Prueba 4: verifica el error de producto inexistente.
  it('debe propagar el error de producto inexistente', async () => {
    serviceMock.create.mockRejectedValue(
      new NotFoundException('Producto no encontrado'),
    );

    await expect(
      controller.create({
        ...dto,
        productoId: 999,
      }),
    ).rejects.toThrow(NotFoundException);
  });

  // Prueba 5: verifica la consulta paginada.
  it('debe listar movimientos con paginacion', async () => {
    const query = {
      page: 1,
      limit: 10,
    };

    const respuesta = {
      data: [movimiento],
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    };

    serviceMock.findAll.mockResolvedValue(respuesta);

    expect(await controller.findAll(query)).toEqual(respuesta);

    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  // Prueba 6: verifica los filtros de búsqueda.
  it('debe enviar correctamente los filtros al servicio', async () => {
    const query = {
      page: 2,
      limit: 5,
      productoId: 1,
      tipo: TipoMovimiento.ENTRADA,
    };

    serviceMock.findAll.mockResolvedValue({
      data: [],
      meta: {
        total: 0,
        page: 2,
        limit: 5,
        totalPages: 0,
      },
    });

    await controller.findAll(query);

    expect(serviceMock.findAll).toHaveBeenCalledWith(query);
  });

  // Prueba 7: verifica la consulta por identificador.
  it('debe consultar un movimiento por ID', async () => {
    serviceMock.findOne.mockResolvedValue(movimiento);

    expect(await controller.findOne(1)).toEqual(movimiento);

    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  // Prueba 8: verifica el error de movimiento inexistente.
  it('debe propagar el error de movimiento inexistente', async () => {
    serviceMock.findOne.mockRejectedValue(
      new NotFoundException('Movimiento no encontrado'),
    );

    await expect(
      controller.findOne(999),
    ).rejects.toThrow(NotFoundException);
  });

  // Pruebas 9, 10 y 11: identificadores fuera del rango válido.
  it.each([0, -1, 2147483648])(
    'debe rechazar el identificador invalido %i',
    (id) => {
      expect(() => controller.findOne(id)).toThrow(
        BadRequestException,
      );

      expect(serviceMock.findOne).not.toHaveBeenCalled();
    },
  );
});
