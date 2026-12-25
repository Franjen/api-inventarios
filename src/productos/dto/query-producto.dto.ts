
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

/**
 * Valida los parámetros utilizados para consultar productos.
 * Permite paginación, búsqueda y filtros.
 */
export class QueryProductoDto {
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

  // Cantidad máxima de productos por página.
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

  // Búsqueda por nombre, SKU o marca.
  @ApiPropertyOptional({
    description: 'Busca por nombre, SKU o marca',
    example: 'Lenovo',
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(120)
  search?: string;

  // Filtra los productos por categoría.
  @ApiPropertyOptional({
    example: 1,
    minimum: 1,
    type: 'integer',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(2147483647)
  categoriaId?: number;

  // Filtra productos activos o inactivos.
  @ApiPropertyOptional({
    example: true,
    type: Boolean,
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === 'true') return true;
    if (value === 'false') return false;
    return value;
  })
  @IsBoolean()
  activo?: boolean;
}
