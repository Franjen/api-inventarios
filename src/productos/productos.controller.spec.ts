
import { Test, TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductosController } from './productos.controller';
import { ProductosService } from './productos.service';

/**
 * Pruebas unitarias del controlador de productos.
 * Comprueba que las peticiones se deleguen
 * correctamente al servicio correspondiente.
 */
describe('ProductosController', () => {
  let controller: ProductosController;

  // Datos de entrada utilizados durante las pruebas.
  const dto = {
    sku: 'LAP-001',
    nombre: 'Laptop Lenovo V15',
    precio: 450.50,
    categoriaId: 1,
  };

  // Simula la respuesta del servicio.
  const producto = {
    id: 1,
    ...dto,
    stock: 0,
    activo: true,
  };

  // Simula los métodos del servicio de productos.
  const serviceMock = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };

  // Inicializa el controlador antes de cada prueba.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        controllers: [ProductosController],
        providers: [
          {
            provide: ProductosService,
            useValue: serviceMock,
          },
        ],
      }).compile();

    controller = module.get<ProductosController>(
      ProductosController,
    );
  });

  // Prueba 1: verifica que el controlador exista.
  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  // Prueba 2: verifica el método POST.
  it('debe registrar un producto', async () => {
    serviceMock.create.mockResolvedValue(producto);

    expect(await controller.create(dto)).toEqual(producto);

    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  // Prueba 3: verifica el listado paginado.
  it('debe listar productos con filtros', async () => {
    const query = {
      page: 1,
      limit: 10,
      categoriaId: 1,
    };

    const respuesta = {
      data: [producto],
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

  // Prueba 4: verifica la consulta por identificador.
  it('debe consultar un producto por ID', async () => {
    serviceMock.findOne.mockResolvedValue(producto);

    expect(await controller.findOne(1)).toEqual(producto);

    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  // Prueba 5: verifica la actualización parcial.
  it('debe actualizar un producto', async () => {
    const cambios = {
      precio: 500,
    };

    const actualizado = {
      ...producto,
      ...cambios,
    };

    serviceMock.update.mockResolvedValue(actualizado);

    expect(await controller.update(1, cambios)).toEqual(
      actualizado,
    );

    expect(serviceMock.update).toHaveBeenCalledWith(
      1,
      cambios,
    );
  });

  // Prueba 6: verifica la eliminación de un producto.
  it('debe eliminar un producto', async () => {
    serviceMock.remove.mockResolvedValue(producto);

    expect(await controller.remove(1)).toEqual(producto);

    expect(serviceMock.remove).toHaveBeenCalledWith(1);
  });
});
