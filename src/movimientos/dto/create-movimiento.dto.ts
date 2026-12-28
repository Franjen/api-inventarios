
import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import { Transform } from 'class-transformer';

import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

import { TipoMovimiento } from '../../generated/prisma/enums';

/**
 * Valida los datos necesarios para registrar
 * una entrada o salida del inventario tecnológico.
 */
export class CreateMovimientoDto {
  // Identificador del producto relacionado.
  @ApiProperty({
    description: 'Identificador del producto tecnológico',
    example: 1,
    minimum: 1,
    maximum: 2147483647,
    type: 'integer',
  })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  productoId!: number;

  // Define si el movimiento incrementa o disminuye el stock.
  @ApiProperty({
    description: 'Tipo de movimiento de inventario',
    enum: TipoMovimiento,
    example: TipoMovimiento.ENTRADA,
  })
  @IsEnum(TipoMovimiento)
  tipo!: TipoMovimiento;

  // Cantidad de unidades que ingresan o salen.
  // No permite cantidades negativas, cero ni decimales.
  @ApiProperty({
    description: 'Cantidad de unidades del movimiento',
    example: 10,
    minimum: 1,
    maximum: 2147483647,
    type: 'integer',
  })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  cantidad!: number;

  // Justificación opcional del movimiento.
  @ApiPropertyOptional({
    description: 'Motivo del movimiento de inventario',
    example: 'Ingreso de laptops Lenovo por compra',
    maxLength: 255,
  })
  @IsOptional()
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(255)
  motivo?: string;
}
