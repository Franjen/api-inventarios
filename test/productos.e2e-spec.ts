
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import request from 'supertest';

import { AppModule } from '../src/app.module';
import { configurarApp } from '../src/app.config';
import { PrismaService } from '../src/prisma/prisma.service';
import { Prisma } from '../src/generated/prisma/client';

/**
 * Pruebas E2E del módulo de productos.
 *
 * Comprueban las peticiones HTTP, las validaciones,
 * la paginación, los filtros y el manejo de excepciones.
 *
 * Prisma se sustituye por un mock para proteger
 * los registros reales almacenados en Supabase.
 */
describe('ProductosController (e2e)', () => {
  let app: INestApplication;

  // Datos válidos para registrar un producto tecnológico.
  const dto = {
    sku: 'LAP-001',
    nombre: 'Laptop Lenovo V15',
    marca: 'Lenovo',
    precio: 450.50,
    categoriaId: 1,
  };

  // Simula un producto almacenado en PostgreSQL.
  const producto = {
    id: 1,
    ...dto,
    precio: new Prisma.Decimal(450.50),
    descripcion: null,
    stock: 0,
stockMinimo: 5,
activo: true,
    createdAt: new Date('2026-12-24T00:00:00.000Z'),
    updatedAt: new Date('2026-12-24T00:00:00.000Z'),
    categoria: {
      id: 1,
      nombre: 'Computadoras',
    },
  };

  // Simula las operaciones de Prisma ORM.
  const prismaMock = {
    $queryRaw: vi.fn(),
    $transaction: vi.fn(),

    producto: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },

    categoria: {
      delete: vi.fn(),
    },
  };

  /**
   * Genera una excepción conocida de Prisma.
   * Permite comprobar el filtro global de excepciones.
   */
  function errorPrisma(codigo: string) {
    return new Prisma.PrismaClientKnownRequestError(
      'Error simulado de Prisma',
      {
        code: codigo,
        clientVersion: '7.10.1',
      },
    );
  }

  // Inicializa la aplicación antes de ejecutar las pruebas.
  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(PrismaService)
        .useValue(prismaMock)
        .compile();

    app = moduleFixture.createNestApplication();

    // Aplica las mismas validaciones de la aplicación real.
    configurarApp(app);

    await app.init();
  });

  // Reinicia los mocks antes de cada prueba.
  beforeEach(() => {
    vi.resetAllMocks();

    prismaMock.$queryRaw.mockResolvedValue([
      { resultado: 1 },
    ]);

    prismaMock.$transaction.mockImplementation(
      (operaciones: Promise<unknown>[]) =>
        Promise.all(operaciones),
    );
  });

  // Cierra la aplicación al finalizar las pruebas.
  afterAll(async () => {
    await app.close();
  });

  // PRUEBA 1: registro correcto de un producto.
  it('POST /productos - debe crear un producto (201)', async () => {
    prismaMock.producto.create.mockResolvedValue(producto);

    const respuesta = await request(app.getHttpServer())
      .post('/productos')
      .send(dto)
      .expect(201);

    expect(respuesta.body.sku).toBe('LAP-001');
    expect(respuesta.body.stock).toBe(0);
    expect(respuesta.body.precio).toBe('450.5');

    expect(prismaMock.producto.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          ...dto,
          stock: 0,
        },
      }),
    );
  });

  // PRUEBA 2: listado paginado.
  it('GET /productos - debe listar productos (200)', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(1);

    const respuesta = await request(app.getHttpServer())
      .get('/productos')
      .expect(200);

    expect(respuesta.body.data).toHaveLength(1);

    expect(respuesta.body.meta).toEqual({
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1,
    });
  });

  // PRUEBA 3: segunda página de resultados.
  it('GET /productos - debe aplicar la paginacion (200)', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(5);

    const respuesta = await request(app.getHttpServer())
      .get('/productos?page=2&limit=2')
      .expect(200);

    expect(respuesta.body.meta.page).toBe(2);
    expect(respuesta.body.meta.limit).toBe(2);
    expect(respuesta.body.meta.totalPages).toBe(3);

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        skip: 2,
        take: 2,
      }),
    );
  });

  // PRUEBA 4: búsqueda por texto.
  it('GET /productos - debe buscar por texto (200)', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(1);

    await request(app.getHttpServer())
      .get('/productos?search=lenovo')
      .expect(200);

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

  // PRUEBA 5: filtro por categoría.
  it('GET /productos - debe filtrar por categoria (200)', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(1);

    await request(app.getHttpServer())
      .get('/productos?categoriaId=1')
      .expect(200);

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          categoriaId: 1,
        },
      }),
    );
  });

  // PRUEBA 6: filtro booleano de productos inactivos.
  it('GET /productos - debe filtrar inactivos (200)', async () => {
    prismaMock.producto.findMany.mockResolvedValue([]);
    prismaMock.producto.count.mockResolvedValue(0);

    await request(app.getHttpServer())
      .get('/productos?activo=false')
      .expect(200);

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          activo: false,
        },
      }),
    );
  });

  // PRUEBA 7: combinación de filtros.
  it('GET /productos - debe combinar filtros (200)', async () => {
    prismaMock.producto.findMany.mockResolvedValue([producto]);
    prismaMock.producto.count.mockResolvedValue(1);

    await request(app.getHttpServer())
      .get('/productos?categoriaId=1&activo=true')
      .expect(200);

    expect(prismaMock.producto.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          categoriaId: 1,
          activo: true,
        },
      }),
    );
  });

  // PRUEBA 8: consulta por identificador.
  it('GET /productos/1 - debe consultar un producto (200)', async () => {
    prismaMock.producto.findUnique.mockResolvedValue(producto);

    const respuesta = await request(app.getHttpServer())
      .get('/productos/1')
      .expect(200);

    expect(respuesta.body.id).toBe(1);
    expect(respuesta.body.sku).toBe('LAP-001');
  });

  // PRUEBA 9: actualización parcial.
  it('PATCH /productos/1 - debe actualizar un producto (200)', async () => {
    prismaMock.producto.update.mockResolvedValue({
      ...producto,
      precio: new Prisma.Decimal(500),
      activo: false,
    });

    const respuesta = await request(app.getHttpServer())
      .patch('/productos/1')
      .send({
        precio: 500,
        activo: false,
      })
      .expect(200);

    expect(respuesta.body.precio).toBe('500');
    expect(respuesta.body.activo).toBe(false);
  });

  // PRUEBA 10: eliminación de un producto.
  it('DELETE /productos/1 - debe eliminar un producto (200)', async () => {
    prismaMock.producto.delete.mockResolvedValue(producto);

    await request(app.getHttpServer())
      .delete('/productos/1')
      .expect(200);

    expect(prismaMock.producto.delete).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });

  // PRUEBA 11: rechazo de SKU duplicado.
  it('POST /productos - debe rechazar SKU duplicado (409)', async () => {
    prismaMock.producto.create.mockRejectedValue(
      errorPrisma('P2002'),
    );

    await request(app.getHttpServer())
      .post('/productos')
      .send(dto)
      .expect(409);
  });

  // PRUEBA 12: rechazo de categoría inexistente.
  it('POST /productos - debe rechazar categoria inexistente (409)', async () => {
    prismaMock.producto.create.mockRejectedValue(
      errorPrisma('P2003'),
    );

    await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        categoriaId: 999999,
      })
      .expect(409);
  });

  // PRUEBA 13: rechazo de precios negativos.
  it('POST /productos - debe rechazar precio negativo (400)', async () => {
    await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        precio: -10,
      })
      .expect(400);

    expect(prismaMock.producto.create).not.toHaveBeenCalled();
  });

  // PRUEBA 14: rechazo de más de dos decimales.
  it('POST /productos - debe rechazar precio con tres decimales (400)', async () => {
    await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        precio: 10.123,
      })
      .expect(400);

    expect(prismaMock.producto.create).not.toHaveBeenCalled();
  });

  // PRUEBA 15: protege el stock durante la creación.
  it('POST /productos - debe rechazar stock directo (400)', async () => {
    await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        stock: 100,
      })
      .expect(400);

    expect(prismaMock.producto.create).not.toHaveBeenCalled();
  });

  // PRUEBA 16: protege el stock durante la actualización.
  it('PATCH /productos/1 - debe rechazar cambio directo de stock (400)', async () => {
    await request(app.getHttpServer())
      .patch('/productos/1')
      .send({
        stock: 500,
      })
      .expect(400);

    expect(prismaMock.producto.update).not.toHaveBeenCalled();
  });

  // PRUEBA 17: límite máximo de paginación.
  it('GET /productos - debe rechazar limit mayor a 100 (400)', async () => {
    await request(app.getHttpServer())
      .get('/productos?limit=101')
      .expect(400);

    expect(prismaMock.producto.findMany).not.toHaveBeenCalled();
  });

  // PRUEBA 18: rechazo de página inválida.
  it('GET /productos - debe rechazar page igual a cero (400)', async () => {
    await request(app.getHttpServer())
      .get('/productos?page=0')
      .expect(400);
  });

  // PRUEBA 19: rechazo de filtro booleano inválido.
  it('GET /productos - debe rechazar activo invalido (400)', async () => {
    await request(app.getHttpServer())
      .get('/productos?activo=abc')
      .expect(400);
  });

  // PRUEBA 20: validación del identificador.
  it('GET /productos/abc - debe rechazar ID invalido (400)', async () => {
    await request(app.getHttpServer())
      .get('/productos/abc')
      .expect(400);
  });

  // PRUEBA 21: consulta de producto inexistente.
  it('GET /productos/999 - debe responder no encontrado (404)', async () => {
    prismaMock.producto.findUnique.mockResolvedValue(null);

    await request(app.getHttpServer())
      .get('/productos/999')
      .expect(404);
  });

  // PRUEBA 22: actualización de producto inexistente.
  it('PATCH /productos/999 - debe responder no encontrado (404)', async () => {
    prismaMock.producto.update.mockRejectedValue(
      errorPrisma('P2025'),
    );

    await request(app.getHttpServer())
      .patch('/productos/999')
      .send({
        precio: 100,
      })
      .expect(404);
  });

  // PRUEBA 23: eliminación de producto inexistente.
  it('DELETE /productos/999 - debe responder no encontrado (404)', async () => {
    prismaMock.producto.delete.mockRejectedValue(
      errorPrisma('P2025'),
    );

    await request(app.getHttpServer())
      .delete('/productos/999')
      .expect(404);
  });

  // PRUEBA 24: protección de categorías relacionadas.
  it('DELETE /categorias/1 - debe proteger categorias relacionadas (409)', async () => {
    prismaMock.categoria.delete.mockRejectedValue(
      errorPrisma('P2003'),
    );

    await request(app.getHttpServer())
      .delete('/categorias/1')
      .expect(409);
  });

  // PRUEBA 25: rechazo de nombres vacíos.
  it('POST /productos - debe rechazar nombre vacio (400)', async () => {
    await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        nombre: '   ',
      })
      .expect(400);

    expect(prismaMock.producto.create).not.toHaveBeenCalled();
  });

  // PRUEBA 26: normalización del SKU.
  it('POST /productos - debe normalizar el SKU (201)', async () => {
    prismaMock.producto.create.mockResolvedValue(producto);

    await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        sku: '  lap-001  ',
      })
      .expect(201);

    expect(prismaMock.producto.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          sku: 'LAP-001',
          stock: 0,
        }),
      }),
    );
  });  // PRUEBA 27: manejo controlado de errores transaccionales.
  it('GET /productos - debe manejar el error P2028 (503)', async () => {
    // Simula un fallo en la transacción de Prisma.
    prismaMock.producto.findMany.mockResolvedValue([]);
    prismaMock.producto.count.mockResolvedValue(0);

    prismaMock.$transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError(
        'Transaction API error: Transaction expired',
        {
          code: 'P2028',
          clientVersion: '7.10.1',
          meta: {
            error: 'Transaction expired',
          },
        },
      ),
    );

    // Comprueba que la API responde de forma controlada.
    const respuesta = await request(app.getHttpServer())
      .get('/productos')
      .expect(503);

    expect(respuesta.body).toEqual({
      statusCode: 503,
      message:
        'No fue posible completar la transacción. Intente nuevamente más tarde',
    });

    // Verifica que no se exponen detalles internos.
    expect(respuesta.body.message).not.toContain('P2028');
    expect(respuesta.body.message).not.toContain('Transaction expired');
  });
    // PRUEBA 28: verifica el contrato de respuesta predeterminado.
  it('POST /productos - debe devolver stock minimo predeterminado (201)', async () => {
    prismaMock.producto.create.mockResolvedValue(producto);

    const respuesta = await request(app.getHttpServer())
      .post('/productos')
      .send(dto)
      .expect(201);

    expect(respuesta.body.stockMinimo).toBe(5);
    expect(respuesta.body.stock).toBe(0);
  });

  // PRUEBA 29: permite configurar el umbral desde Flutter.
  it('POST /productos - debe aceptar stock minimo personalizado (201)', async () => {
    prismaMock.producto.create.mockResolvedValue({
      ...producto,
      stockMinimo: 10,
    });

    const respuesta = await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        stockMinimo: 10,
      })
      .expect(201);

    expect(respuesta.body.stockMinimo).toBe(10);
    expect(respuesta.body.stock).toBe(0);

    expect(prismaMock.producto.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stockMinimo: 10,
          stock: 0,
        }),
      }),
    );
  });

  // PRUEBA 30: permite utilizar cero como umbral.
  it('POST /productos - debe aceptar stock minimo cero (201)', async () => {
    prismaMock.producto.create.mockResolvedValue({
      ...producto,
      stockMinimo: 0,
    });

    const respuesta = await request(app.getHttpServer())
      .post('/productos')
      .send({
        ...dto,
        stockMinimo: 0,
      })
      .expect(201);

    expect(respuesta.body.stockMinimo).toBe(0);
  });

  // PRUEBAS 31 A 36: rechaza valores incompatibles.
  it.each([
    -1,
    2.5,
    '5',
    null,
    true,
    2147483648,
  ])(
    'POST /productos - debe rechazar stock minimo invalido %s (400)',
    async (stockMinimo) => {
      await request(app.getHttpServer())
        .post('/productos')
        .send({
          ...dto,
          stockMinimo,
        })
        .expect(400);

      expect(
        prismaMock.producto.create,
      ).not.toHaveBeenCalled();
    },
  );

  // PRUEBA 37: actualiza el umbral sin modificar existencias.
  it('PATCH /productos/1 - debe actualizar stock minimo (200)', async () => {
    prismaMock.producto.update.mockResolvedValue({
      ...producto,
      stock: 20,
      stockMinimo: 15,
    });

    const respuesta = await request(app.getHttpServer())
      .patch('/productos/1')
      .send({
        stockMinimo: 15,
      })
      .expect(200);

    expect(respuesta.body.stockMinimo).toBe(15);
    expect(respuesta.body.stock).toBe(20);

    expect(prismaMock.producto.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: {
          stockMinimo: 15,
        },
      }),
    );
  });

  // PRUEBAS 38 A 43: protege la actualización del umbral.
  it.each([
    -1,
    2.5,
    '5',
    null,
    true,
    2147483648,
  ])(
    'PATCH /productos/1 - debe rechazar stock minimo invalido %s (400)',
    async (stockMinimo) => {
      await request(app.getHttpServer())
        .patch('/productos/1')
        .send({
          stockMinimo,
        })
        .expect(400);

      expect(
        prismaMock.producto.update,
      ).not.toHaveBeenCalled();
    },
  );

  // PRUEBA 44: verifica los datos que recibirá Flutter.
  it('GET /productos - debe incluir stock y stock minimo (200)', async () => {
    prismaMock.producto.findMany.mockResolvedValue([
      producto,
    ]);

    prismaMock.producto.count.mockResolvedValue(1);

    const respuesta = await request(app.getHttpServer())
      .get('/productos')
      .expect(200);

    expect(respuesta.body.data[0]).toMatchObject({
      stock: 0,
      stockMinimo: 5,
    });
  });

  // PRUEBA 45: verifica el detalle individual del producto.
  it('GET /productos/1 - debe incluir stock minimo (200)', async () => {
    prismaMock.producto.findUnique.mockResolvedValue(producto);

    const respuesta = await request(app.getHttpServer())
      .get('/productos/1')
      .expect(200);

    expect(respuesta.body.stockMinimo).toBe(5);
  });
});
