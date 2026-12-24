
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { CategoriasService } from './categorias.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Pruebas unitarias del servicio de categorías.
 *
 * Se simula Prisma para comprobar la lógica
 * sin modificar la base de datos real de Supabase.
 */
describe('CategoriasService', () => {
  let service: CategoriasService;

  // Registro utilizado como ejemplo en las pruebas.
  const categoria = {
    id: 1,
    nombre: 'Computadoras',
    descripcion: 'Equipos informáticos',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Simulación de las operaciones de Prisma.
  const prismaMock = {
    categoria: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
  };

  // Prepara un módulo independiente antes de cada prueba.
  beforeEach(async () => {
    vi.resetAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          CategoriasService,
          {
            provide: PrismaService,
            useValue: prismaMock,
          },
        ],
      }).compile();

    service = module.get<CategoriasService>(
      CategoriasService,
    );
  });

  // Verifica que el servicio pueda inicializarse.
  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  // Verifica la creación de una categoría.
  it('debe crear una categoría', async () => {
    const dto = {
      nombre: 'Computadoras',
      descripcion: 'Equipos informáticos',
    };

    prismaMock.categoria.create.mockResolvedValue(categoria);

    const resultado = await service.create(dto);

    expect(resultado).toEqual(categoria);
    expect(prismaMock.categoria.create).toHaveBeenCalledWith({
      data: dto,
    });
  });

  // Verifica el listado ordenado por nombre.
  it('debe listar las categorías alfabéticamente', async () => {
    prismaMock.categoria.findMany.mockResolvedValue([
      categoria,
    ]);

    const resultado = await service.findAll();

    expect(resultado).toEqual([categoria]);
    expect(prismaMock.categoria.findMany).toHaveBeenCalledWith({
      orderBy: { nombre: 'asc' },
    });
  });

  // Verifica el comportamiento cuando no existen categorías.
  it('debe devolver un arreglo vacío', async () => {
    prismaMock.categoria.findMany.mockResolvedValue([]);

    expect(await service.findAll()).toEqual([]);
  });

  // Verifica la búsqueda por identificador.
  it('debe encontrar una categoría por ID', async () => {
    prismaMock.categoria.findUnique.mockResolvedValue(
      categoria,
    );

    expect(await service.findOne(1)).toEqual(categoria);

    expect(
      prismaMock.categoria.findUnique,
    ).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });

  // Verifica el error cuando el registro no existe.
  it('debe lanzar NotFoundException si no existe', async () => {
    prismaMock.categoria.findUnique.mockResolvedValue(null);

    await expect(service.findOne(999)).rejects.toThrow(
      NotFoundException,
    );
  });

  // Verifica la actualización parcial de una categoría.
  it('debe actualizar una categoría', async () => {
    const dto = {
      nombre: 'Laptops',
    };

    const actualizada = {
      ...categoria,
      ...dto,
    };

    prismaMock.categoria.update.mockResolvedValue(actualizada);

    expect(await service.update(1, dto)).toEqual(actualizada);

    expect(prismaMock.categoria.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: dto,
    });
  });

  // Verifica la eliminación de una categoría.
  it('debe eliminar una categoría', async () => {
    prismaMock.categoria.delete.mockResolvedValue(categoria);

    expect(await service.remove(1)).toEqual(categoria);

    expect(prismaMock.categoria.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });
});
