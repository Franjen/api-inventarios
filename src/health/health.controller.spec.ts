import { Test, TestingModule } from '@nestjs/testing';
import { vi } from 'vitest';

import { HealthController } from './health.controller';
import { HealthService } from './health.service';

/**
 * Pruebas unitarias del controlador Health.
 */
describe('HealthController', () => {
  let controller: HealthController;

  // Respuesta simulada del servicio.
  const respuesta = {
    status: 'ok',
    service: 'api-inventarios',
    db: 'ok',
    timestamp: '2026-12-22T00:00:00.000Z',
  };

  // Simula el método asíncrono del servicio.
  const healthServiceMock = {
    check: vi.fn().mockResolvedValue(respuesta),
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    const module: TestingModule =
      await Test.createTestingModule({
        controllers: [HealthController],
        providers: [
          {
            provide: HealthService,
            useValue: healthServiceMock,
          },
        ],
      }).compile();

    controller =
      module.get<HealthController>(HealthController);
  });

  // Comprueba que el controlador exista.
  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  // Comprueba la respuesta del controlador.
  it('debe devolver el estado de la API', async () => {
    expect(await controller.check()).toEqual(respuesta);
  });

  // Comprueba que delegue la lógica al servicio.
  it('debe llamar al método check del servicio', async () => {
    await controller.check();

    expect(healthServiceMock.check)
      .toHaveBeenCalledTimes(1);
  });
});