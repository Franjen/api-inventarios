
import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

/**
 * Servicio encargado de gestionar las categorías
 * del inventario tecnológico en PostgreSQL.
 */
@Injectable()
export class CategoriasService {
  // Inyecta el servicio global de Prisma.
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  /**
   * Registra una nueva categoría.
   */
  create(dto: CreateCategoriaDto) {
    return this.prisma.categoria.create({
      data: dto,
    });
  }

  /**
   * Obtiene todas las categorías ordenadas
   * alfabéticamente por su nombre.
   */
  findAll() {
    return this.prisma.categoria.findMany({
      orderBy: {
        nombre: 'asc',
      },
    });
  }

  /**
   * Busca una categoría mediante su identificador.
   * Devuelve HTTP 404 cuando no existe.
   */
  async findOne(id: number) {
    const categoria = await this.prisma.categoria.findUnique({
      where: { id },
    });

    if (!categoria) {
      throw new NotFoundException(
        `La categoría ${id} no existe`,
      );
    }

    return categoria;
  }

  /**
   * Actualiza los campos proporcionados de una categoría.
   * Prisma genera P2025 si el registro no existe.
   */
  update(id: number, dto: UpdateCategoriaDto) {
    return this.prisma.categoria.update({
      where: { id },
      data: dto,
    });
  }

  /**
   * Elimina una categoría mediante su identificador.
   * El filtro global controla los errores de Prisma.
   */
  remove(id: number) {
    return this.prisma.categoria.delete({
      where: { id },
    });
  }
}
