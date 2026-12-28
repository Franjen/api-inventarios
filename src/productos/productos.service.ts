
import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { QueryProductoDto } from './dto/query-producto.dto';

// Incluye únicamente los datos necesarios de la categoría.
// Evita devolver información innecesaria en cada consulta.
const incluirCategoria = {
  categoria: {
    select: {
      id: true,
      nombre: true,
    },
  },
};

/**
 * Servicio encargado de gestionar los productos
 * del inventario tecnológico.
 */
@Injectable()
export class ProductosService {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Registra un nuevo producto.
   * El stock inicial es cero y se gestionará mediante movimientos.
   */
  /**
 * Registra un nuevo producto tecnológico.
 * El stock inicial siempre será cero.
 * El stock mínimo permite configurar alertas de inventario
 * para la aplicación móvil Flutter.
 */
create(dto: CreateProductoDto) {
  return this.prisma.producto.create({
    data: {
      // Asigna explícitamente los campos autorizados.
      sku: dto.sku,
      nombre: dto.nombre,
      descripcion: dto.descripcion,
      marca: dto.marca,
      precio: dto.precio,
      activo: dto.activo,
      categoriaId: dto.categoriaId,

      // Umbral configurable para las alertas de inventario.
      // Si se omite, Prisma utiliza el valor predeterminado.
      stockMinimo: dto.stockMinimo,

      // El stock inicial siempre será cero.
      // Solo podrá modificarse mediante movimientos.
      stock: 0,
    },
    include: incluirCategoria,
  });
}

  /**
   * Consulta productos utilizando paginación,
   * búsqueda por texto y filtros opcionales.
   */
  async findAll(query: QueryProductoDto) {
    const {
      page,
      limit,
      search,
      categoriaId,
      activo,
    } = query;

    // Construye dinámicamente los filtros de búsqueda.
    const where: Prisma.ProductoWhereInput = {
      ...(categoriaId !== undefined && {
        categoriaId,
      }),

      ...(activo !== undefined && {
        activo,
      }),

      ...(search && {
        OR: [
          {
            nombre: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            sku: {
              contains: search,
              mode: 'insensitive',
            },
          },
          {
            marca: {
              contains: search,
              mode: 'insensitive',
            },
          },
        ],
      }),
    };

    // Ejecuta la consulta y el conteo dentro de una transacción
    // para mantener consistencia entre los datos y la paginación.
    const [data, total] = await this.prisma.$transaction(
      [
        this.prisma.producto.findMany({
          where,
          include: incluirCategoria,
          orderBy: {
            id: 'asc',
          },
          skip: (page - 1) * limit,
          take: limit,
        }),

        this.prisma.producto.count({
          where,
        }),
      ],
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );

    // Devuelve los productos y la información de paginación.
    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Busca un producto mediante su identificador.
   * Devuelve un error HTTP 404 cuando no existe.
   */
  async findOne(id: number) {
    const producto = await this.prisma.producto.findUnique({
      where: {
        id,
      },
      include: incluirCategoria,
    });

    if (!producto) {
      throw new NotFoundException(
        `El producto ${id} no existe`,
      );
    }

    return producto;
  }

  /**
   * Actualiza parcialmente los datos de un producto.
   * No permite modificar directamente el stock mediante el DTO.
   */
  update(id: number, dto: UpdateProductoDto) {
    return this.prisma.producto.update({
      where: {
        id,
      },
      data: dto,
      include: incluirCategoria,
    });
  }

  /**
   * Elimina un producto mediante su identificador.
   * Los errores de Prisma serán gestionados por el filtro global.
   */
  remove(id: number) {
    return this.prisma.producto.delete({
      where: {
        id,
      },
    });
  }
}
