import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

/**
 * Valida los datos necesarios para registrar un producto tecnológico.
 * El stock no se recibe porque será gestionado mediante movimientos.
 */
export class CreateProductoDto {
  // Código único de identificación del producto.
  @ApiProperty({ example: 'LAP-001', maxLength: 30 })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  sku: string;

  // Nombre comercial del producto.
  @ApiProperty({ example: 'Laptop Lenovo V15', maxLength: 120 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre: string;

  // Descripción opcional de las características técnicas.
  @ApiPropertyOptional({
    example: 'Laptop Ryzen 5, 8 GB RAM y SSD de 512 GB',
    maxLength: 255,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string | null;

  // Marca o fabricante del producto.
  @ApiPropertyOptional({
    example: 'Lenovo',
    maxLength: 80,
    nullable: true,
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  marca?: string | null;

  // Precio unitario positivo con máximo dos decimales.
  @ApiProperty({ example: 450.5, minimum: 0.01 })
  @IsNumber({
    maxDecimalPlaces: 2,
    allowNaN: false,
    allowInfinity: false,
  })
  @Min(0.01)
  @Max(9999999999.99)
  precio: number;

  // Cantidad mínima de existencias para generar alertas.
  // Este valor será utilizado por Flutter para determinar
  // si un producto está disponible, tiene stock bajo o está agotado.
  @ApiPropertyOptional({
    example: 5,
    default: 5,
    minimum: 0,
    maximum: 2147483647,
    type: 'integer',
    description: 'Cantidad mínima para generar alertas de inventario',
  })
  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(2147483647)
  stockMinimo?: number;

  // Estado del producto dentro del inventario.
  @ApiPropertyOptional({ example: true, default: true })
  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  activo?: boolean;

  // Identificador de una categoría existente.
  @ApiProperty({ example: 1, minimum: 1, type: 'integer' })
  @IsInt()
  @Min(1)
  @Max(2147483647)
  categoriaId: number;
}
