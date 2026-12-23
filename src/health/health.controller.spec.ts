import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';
import { HealthService } from './health.service';

/**
 * Pruebas unitarias del controlador Health.
 * Verifican la comunicación entre controlador y servicio.
 */
describe('HealthController', () => {
  let controller: HealthController;

  // Simula el servicio para probar únicamente el controlador.
  const healthServiceMock = {
    check: jest.fn().mockReturnValue({
      status: 'ok',
      service: 'api-inventarios',
    }),
  };

  // Configura el módulo de pruebas.
  beforeEach(async () => {
    jest.clearAllMocks();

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

  // Verifica que el controlador se haya creado.
  it('debe estar definido', () => {
    expect(controller).toBeDefined();
  });

  // Verifica la respuesta del controlador.
  it('debe devolver el estado de la API', () => {
    expect(controller.check()).toEqual({
      status: 'ok',
      service: 'api-inventarios',
    });
  });

  // Verifica que el controlador delegue la lógica al servicio.
  it('debe llamar al método check del servicio', () => {
    controller.check();

    expect(healthServiceMock.check)
      .toHaveBeenCalledTimes(1);
  });
});