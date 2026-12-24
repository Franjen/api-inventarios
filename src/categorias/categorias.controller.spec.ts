
import { Test, TestingModule } from '@nestjs/testing';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { CategoriasController } from './categorias.controller';
import { CategoriasService } from './categorias.service';

/**
 * Pruebas unitarias del controlador de categorías.
 *
 * Se simula el servicio para verificar que el
 * controlador delegue correctamente las operaciones.
 */
describe('CategoriasController', () => {
  let controller: CategoriasController;

  // Categoría utilizada como dato de prueba.
  const categoria = {
    id: 1,
    nombre: 'Computadoras',
    descripcion: 'Equipos informáticos',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Simulación de los métodos del servicio.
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
        controllers: [CategoriasController],
        providers: [
          {
            provide: CategoriasService,
            useValue: serviceMock,
          },
        ],
      }).compile();

    controller = module.get<CategoriasController>(
      CategoriasController,
    );
  });

  // Verifica la inicialización del controlador.
  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  // Verifica la delegación del método POST.
  it('debe crear una categoría', async () => {
    const dto = {
      nombre: 'Computadoras',
    };

    serviceMock.create.mockResolvedValue(categoria);

    expect(await controller.create(dto)).toEqual(categoria);
    expect(serviceMock.create).toHaveBeenCalledWith(dto);
  });

  // Verifica la delegación del método GET.
  it('debe listar las categorías', async () => {
    serviceMock.findAll.mockResolvedValue([categoria]);

    expect(await controller.findAll()).toEqual([categoria]);
    expect(serviceMock.findAll).toHaveBeenCalledOnce();
  });

  // Verifica la consulta por identificador.
  it('debe consultar una categoría por ID', async () => {
    serviceMock.findOne.mockResolvedValue(categoria);

    expect(await controller.findOne(1)).toEqual(categoria);
    expect(serviceMock.findOne).toHaveBeenCalledWith(1);
  });

  // Verifica la delegación del método PATCH.
  it('debe actualizar una categoría', async () => {
    const dto = {
      nombre: 'Laptops',
    };

    const actualizada = {
      ...categoria,
      ...dto,
    };

    serviceMock.update.mockResolvedValue(actualizada);

    expect(await controller.update(1, dto)).toEqual(actualizada);
    expect(serviceMock.update).toHaveBeenCalledWith(1, dto);
  });

  // Verifica la delegación del método DELETE.
  it('debe eliminar una categoría', async () => {
    serviceMock.remove.mockResolvedValue(categoria);

    expect(await controller.remove(1)).toEqual(categoria);
    expect(serviceMock.remove).toHaveBeenCalledWith(1);
  });
});
