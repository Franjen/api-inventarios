
import { PartialType } from '@nestjs/swagger';
import { CreateProductoDto } from './create-producto.dto';

/**
 * Permite actualizar parcialmente los datos de un producto.
 * Reutiliza las validaciones del DTO de creación.
 * No permite modificar directamente el stock.
 */
export class UpdateProductoDto extends PartialType(
  CreateProductoDto,
  {
    skipNullProperties: false,
  },
) {}
