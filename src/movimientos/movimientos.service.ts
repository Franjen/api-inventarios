
import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { TipoMovimiento } from '../generated/prisma/enums';

import { CreateMovimientoDto } from './dto/create-movimiento.dto';
import { QueryMovimientoDto } from './dto/query-movimiento.dto';

/**
 * Gestiona las entradas, salidas y consultas
 * del inventario tecnológico.
 *
 * Garantiza la integridad del stock mediante
 * transacciones y actualizaciones atómicas.
 */
@Injectable()
export class MovimientosService {
 // Inyecta explícitamente el servicio de acceso a PostgreSQL.
constructor(
  @Inject(PrismaService)
  private readonly prisma: PrismaService,
) {}

  /**
   * Registra un movimiento y actualiza el stock.
   *
   * Ambas operaciones pertenecen a una misma transacción.
   * Si una falla, Prisma revierte todos los cambios.
   */
  async create(dto: CreateMovimientoDto) {
    return this.prisma.$transaction(async (tx) => {
      // Extrae los datos previamente validados.
      const { productoId, tipo, cantidad, motivo } = dto;

      if (tipo === TipoMovimiento.ENTRADA) {
        // Incrementa el stock de forma atómica.
        // También evita superar el máximo de PostgreSQL INT.
        const resultado = await tx.producto.updateMany({
          where: {
            id: productoId,
            stock: {
              lte: 2147483647 - cantidad,
            },
          },
          data: {
            stock: {
              increment: cantidad,
            },
          },
        });

        // Comprueba si fue posible actualizar el producto.
        if (resultado.count === 0) {
          const producto = await tx.producto.findUnique({
            where: { id: productoId },
            select: { id: true },
          });

          if (!producto) {
            throw new NotFoundException(
              'Producto no encontrado',
            );
          }

          throw new ConflictException(
            'La entrada supera el stock máximo permitido',
          );
        }
      } else {
        // Actualización condicional y atómica.
        // Solo resta cuando existe suficiente stock.
        const resultado = await tx.producto.updateMany({
          where: {
            id: productoId,
            stock: {
              gte: cantidad,
            },
          },
          data: {
            stock: {
              decrement: cantidad,
            },
          },
        });

        // Si no se actualizó ninguna fila, determina
        // si el producto no existe o no tiene stock suficiente.
        if (resultado.count === 0) {
          const producto = await tx.producto.findUnique({
            where: { id: productoId },
            select: { id: true },
          });

          if (!producto) {
            throw new NotFoundException(
              'Producto no encontrado',
            );
          }

          throw new ConflictException(
            'Stock insuficiente para realizar la salida',
          );
        }
      }

      // Registra el movimiento utilizando el mismo
      // cliente transaccional tx.
      return tx.movimiento.create({
        data: {
          productoId,
          tipo,
          cantidad,
          motivo,
        },
        include: {
          producto: {
            select: {
              id: true,
              sku: true,
              nombre: true,
              stock: true,
            },
          },
        },
      });
    });
  }

  /**
   * Consulta el historial de movimientos.
   *
   * Permite paginación y filtros por producto
   * y tipo de movimiento.
   */
  async findAll(query: QueryMovimientoDto) {
    const { page, limit, productoId, tipo } = query;

    // Calcula cuántos registros deben omitirse.
    const skip = (page - 1) * limit;

    // Construye los filtros dinámicamente.
    const where: Prisma.MovimientoWhereInput = {};

    if (productoId !== undefined) {
      where.productoId = productoId;
    }

    if (tipo !== undefined) {
      where.tipo = tipo;
    }

    // Obtiene los datos y el total desde una
    // misma instantánea de la base de datos.
    const [data, total] = await this.prisma.$transaction(
      [
        this.prisma.movimiento.findMany({
          where,
          skip,
          take: limit,

          // Orden descendente y determinista.
          orderBy: [
            { createdAt: 'desc' },
            { id: 'desc' },
          ],

          include: {
            producto: {
              select: {
                id: true,
                sku: true,
                nombre: true,
              },
            },
          },
        }),

        this.prisma.movimiento.count({ where }),
      ],
      {
        isolationLevel:
          Prisma.TransactionIsolationLevel.RepeatableRead,
      },
    );

    // Devuelve los movimientos y sus datos de paginación.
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
   * Consulta un movimiento específico por su ID.
   */
  async findOne(id: number) {
    const movimiento =
      await this.prisma.movimiento.findUnique({
        where: { id },
        include: {
          producto: {
            select: {
              id: true,
              sku: true,
              nombre: true,
            },
          },
        },
      });

    // Devuelve HTTP 404 cuando el movimiento no existe.
    if (!movimiento) {
      throw new NotFoundException(
        'Movimiento no encontrado',
      );
    }

    return movimiento;
  }
}
