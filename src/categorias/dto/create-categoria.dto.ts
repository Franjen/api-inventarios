
import {
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';

import {
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

import { Transform } from 'class-transformer';

/**
 * DTO encargado de validar los datos necesarios
 * para crear una categoría del inventario tecnológico.
 */
export class CreateCategoriaDto {
  // Nombre obligatorio y único de la categoría.
  @ApiProperty({
    example: 'Computadoras',
    description: 'Nombre de la categoría tecnológica',
    maxLength: 80,
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  nombre: string;

  // Descripción opcional de la categoría.
  @ApiPropertyOptional({
    example: 'Laptops y computadoras de escritorio',
    description: 'Descripción de la categoría',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  descripcion?: string;
}
