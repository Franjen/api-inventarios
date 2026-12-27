
import { ApiPropertyOptional } from '@nestjs/swagger';

import { Type } from 'class-transformer';

import {
  IsEnum,
  IsInt,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

import { TipoMovimiento } from '../../generated/prisma/enums';

/**
 * Valida los parámetros utilizados para consultar
 * el historial de movimientos del inventario.
 *
 * Permite paginación y filtros por producto y tipo.
 */
export class QueryMovimientoDto {
  // Número de página solicitada.
  @ApiPropertyOptional({
    default: 1,
    minimum: 1,
    maximum: 1000000,
    type: 'integer',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page = 1;

  // Cantidad máxima de movimientos por página.
  @ApiPropertyOptional({
    default: 10,
    minimum: 1,
    maximum: 100,
    type: 'integer',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  // Permite consultar los movimientos de un producto.
  @ApiPropertyOptional({
    description: 'Filtrar por identificador del producto',
    example: 1,
    minimum: 1,
    maximum: 2147483647,
    type: 'integer',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  productoId?: number;

  // Permite consultar únicamente entradas o salidas.
  @ApiPropertyOptional({
    description: 'Filtrar por tipo de movimiento',
    enum: TipoMovimiento,
    example: TipoMovimiento.ENTRADA,
  })
  @IsOptional()
  @IsEnum(TipoMovimiento)
  tipo?: TipoMovimiento;
}
