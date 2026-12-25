
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ProductosService } from './productos.service';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';

/**
 * Pruebas unitarias del servicio de productos.
 * Se utiliza un Prisma simulado para evitar modificaciones
 * en la base de datos real de Supabase.
 */
describe('ProductosService', () => {
  let service: ProductosService;

  // Datos tecnológicos utilizados durante las pruebas.
  const dto = {
    sku: 'LAP-001',
    nombre: 'Laptop Lenovo V15',
    marca: 'Lenovo',
    precio: 450.50,
    categoriaId: 1,
  };

  // Simula un producto registrado en PostgreSQL.
  const producto = {
    id: 1,
    ...dto,
    precio: new Prisma.Decimal(450.50),
    descripcion: null,
    stock: 0,
    activo: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    categoria: {
      id: 1,
      nombre: 'Computadoras',
    },
  };

  // Simula los métodos utilizados por PrismaService.
  const prismaMock = {
    producto: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    $transaction: vi.fn(),
  };

  // Prepara un entorno independiente antes de cada prueba.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          ProductosService,
          {
            provide: PrismaService,
            useValue: prismaMock,
          },
        ],
      }).compile();

    service = module.get<ProductosService>(
      ProductosService,
    );

    // Simula la ejecución de una transacción de consultas.
    prismaMock.$transaction.mockImplementation(
      (operaciones: Promise<unknown>[]) =>
        Promise.all(operaciones),
    );
  });

  // Prueba 1: comprueba la creación del servicio.
  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  // Prueba 2: verifica el registro de un producto.
  it('debe crear un producto con stock inicial cero', async () => {
    prismaMock.producto.create.mockResolvedValue(producto);

    const resultado = await service.create(dto);

    expect(resultado).toEqual(producto);

    expect(prismaMock.producto.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...dto,
          stock: 0,
        },
      }),
    );
  });

  // Prueba 3: verifica la paginación predeterminada.
  it('debe listar productos con paginacion', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(1);

    const resultado = await service.findAll({
      page: 1,
      limit: 10,
    });

    expect(resultado).toEqual({
      data: [producto],
      meta: {
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    });
  });

  // Prueba 4: comprueba el desplazamiento entre páginas.
  it('debe calcular correctamente la segunda pagina', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(5);

    const resultado = await service.findAll({
      page: 2,
      limit: 2,
    });

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 2,
        take: 2,
      }),
    );

    expect(resultado.meta.totalPages).toBe(3);
  });

  // Prueba 5: verifica el filtro por categoría.
  it('debe filtrar productos por categoria', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(1);

    await service.findAll({
      page: 1,
      limit: 10,
      categoriaId: 1,
    });

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          categoriaId: 1,
        },
      }),
    );
  });

  // Prueba 6: comprueba la búsqueda sin distinguir mayúsculas.
  it('debe buscar por nombre, SKU o marca', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(1);

    await service.findAll({
      page: 1,
      limit: 10,
      search: 'lenovo',
    });

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            {
              nombre: {
                contains: 'lenovo',
                mode: 'insensitive',
              },
            },
            {
              sku: {
                contains: 'lenovo',
                mode: 'insensitive',
              },
            },
            {
              marca: {
                contains: 'lenovo',
                mode: 'insensitive',
              },
            },
          ],
        },
      }),
    );
  });

  // Prueba 7: comprueba el filtro booleano false.
  it('debe filtrar productos inactivos', async () => {
    prismaMock.producto.findMany.mockResolvedValue([]);
    prismaMock.producto.count.mockResolvedValue(0);

    const resultado = await service.findAll({
      page: 1,
      limit: 10,
      activo: false,
    });

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          activo: false,
        },
      }),
    );

    expect(resultado.meta.total).toBe(0);
  });

  // Prueba 8: comprueba el nivel de aislamiento.
  it('debe utilizar una transaccion RepeatableRead', async () => {
    prismaMock.producto.findMany.mockResolvedValue([]);
    prismaMock.producto.count.mockResolvedValue(0);

    await service.findAll({
      page: 1,
      limit: 10,
    });

    expect(prismaMock.$transaction).toHaveBeenCalledWith(
      expect.any(Array),
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );
  });

  // Prueba 9: consulta un producto existente.
  it('debe encontrar un producto por ID', async () => {
    prismaMock.producto.findUnique.mockResolvedValue(producto);

    expect(await service.findOne(1)).toEqual(producto);
  });

  // Prueba 10: comprueba el error de producto inexistente.
  it('debe lanzar NotFoundException si no existe', async () => {
    prismaMock.producto.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(
      NotFoundException,
    );
  });

  // Prueba 11: comprueba la actualización de un producto.
  it('debe actualizar un producto', async () => {
    const cambios = {
      nombre: 'Laptop Lenovo actualizada',
      activo: false,
    };

    const actualizado = {
      ...producto,
      ...cambios,
    };

    prismaMock.producto.update.mockResolvedValue(actualizado);

    expect(await service.update(1, cambios)).toEqual(actualizado);

    expect(prismaMock.producto.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: cambios,
      }),
    );
  });

  // Prueba 12: comprueba la eliminación de un producto.
  it('debe eliminar un producto por ID', async () => {
    prismaMock.producto.delete.mockResolvedValue(producto);

    expect(await service.remove(1)).toEqual(producto);

    expect(prismaMock.producto.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});
