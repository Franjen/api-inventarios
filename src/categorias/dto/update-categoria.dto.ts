
import { PartialType } from '@nestjs/swagger';
import { CreateCategoriaDto } from './create-categoria.dto';

/**
 * DTO encargado de validar la actualización
 * de una categoría existente.
 *
 * PartialType permite actualizar únicamente
 * los campos enviados por el cliente.
 *
 * Se omiten los campos ausentes, pero se mantienen
 * las validaciones de los campos proporcionados.
 */
export class UpdateCategoriaDto extends PartialType(
  CreateCategoriaDto,
  { skipNullProperties: false },
) {}
