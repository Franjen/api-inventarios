import { Test, TestingModule } from '@nestjs/testing';
import { ServiceUnavailableException } from '@nestjs/common';
import { vi } from 'vitest';

import { HealthService } from './health.service';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Pruebas unitarias del servicio Health.
 * Simulan la conexión con PostgreSQL sin depender de Supabase.
 */
describe('HealthService', () => {
  let service: HealthService;

  // Simula las consultas realizadas mediante Prisma.
  const prismaMock = {
    $queryRaw: vi.fn(),
  };

  // Prepara el entorno antes de cada prueba.
  beforeEach(async () => {
    vi.resetAllMocks();

    // Simula una consulta exitosa a PostgreSQL.
    prismaMock.$queryRaw.mockResolvedValue([{ result: 1 }]);

    const module: TestingModule =
      await Test.createTestingModule({
        providers: [
          HealthService,
          {
            provide: PrismaService,
            useValue: prismaMock,
          },
        ],
      }).compile();

    service = module.get<HealthService>(HealthService);
  });

  // Verifica que el servicio exista.
  it('debe estar definido', () => {
    expect(service).toBeDefined();
  });

  // Comprueba el estado general de la API.
  it('debe devolver el estado ok', async () => {
    const resultado = await service.check();

    expect(resultado.status).toBe('ok');
  });

  // Comprueba el nombre de nuestra API.
  it('debe identificar la API de inventarios', async () => {
    const resultado = await service.check();

    expect(resultado.service).toBe('api-inventarios');
  });

  // Comprueba el estado de la base de datos.
  it('debe devolver el estado correcto de PostgreSQL', async () => {
    const resultado = await service.check();

    expect(resultado.db).toBe('ok');
  });

  // Comprueba que se ejecute la consulta a PostgreSQL.
  it('debe consultar la base de datos', async () => {
    await service.check();

    expect(prismaMock.$queryRaw).toHaveBeenCalledTimes(1);
  });

  // Comprueba la estructura completa de la respuesta.
  it('debe devolver la respuesta completa', async () => {
    const resultado = await service.check();

    expect(resultado).toEqual({
      status: 'ok',
      service: 'api-inventarios',
      db: 'ok',
      timestamp: expect.any(String),
    });
  });

  // Simula una falla de conexión con PostgreSQL.
  it('debe devolver HTTP 503 si falla la base de datos', async () => {
    prismaMock.$queryRaw.mockRejectedValue(
      new Error('Error de conexión simulado'),
    );

    await expect(service.check()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});