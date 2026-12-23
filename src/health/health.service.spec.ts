import { Test, TestingModule } from '@nestjs/testing';
import { HealthService } from './health.service';

/**
 * Pruebas unitarias del servicio Health.
 * Verifican su funcionamiento de forma independiente.
 */
describe('HealthService', () => {
  let service: HealthService;

  // Prepara el servicio antes de cada prueba.
  beforeEach(async () => {
    const module: TestingModule =
      await Test.createTestingModule({
        providers: [HealthService],
      }).compile();

    service = module.get<HealthService>(HealthService);
  });

  // Comprueba que el servicio se haya creado correctamente.
  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  // Comprueba que la API devuelva un estado correcto.
  it('debe devolver el estado ok', () => {
    expect(service.check().status).toBe('ok');
  });

  // Comprueba el nombre de nuestro servicio.
  it('debe identificar la API de inventarios', () => {
    expect(service.check().service).toBe('api-inventarios');
  });

  // Comprueba la estructura completa de la respuesta.
  it('debe devolver la respuesta completa del Health Check', () => {
    expect(service.check()).toEqual({
      status: 'ok',
      service: 'api-inventarios',
    });
  });
});