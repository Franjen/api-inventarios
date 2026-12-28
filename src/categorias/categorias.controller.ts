
import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  ParseIntPipe,
  Inject,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiUnauthorizedResponse,
  ApiForbiddenResponse,
} from '@nestjs/swagger';

import { CategoriasService } from './categorias.service';
import { CreateCategoriaDto } from './dto/create-categoria.dto';
import { UpdateCategoriaDto } from './dto/update-categoria.dto';

import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/enums';

/**
 * Controlador REST encargado de recibir
 * las solicitudes HTTP relacionadas con las categorías
 * del sistema de Inventario Tecnológico.
 *
 * Las operaciones de consulta requieren autenticación.
 * Las operaciones de creación, actualización y eliminación
 * están reservadas para usuarios con el rol ADMIN.
 */
@ApiTags('Categorías')
@ApiBearerAuth()
// Documenta el rechazo de solicitudes sin un JWT válido.
@ApiUnauthorizedResponse({
  description: 'Token de autenticación requerido, inválido o expirado',
})
@Controller('categorias')
export class CategoriasController {
  constructor(
    @Inject(CategoriasService)
    private readonly categoriasService: CategoriasService,
  ) {}

  /**
   * POST /categorias
   * Crea una nueva categoría.
   * Operación exclusiva del administrador.
   */
  @Roles(Rol.ADMIN)
  @Post()
  @ApiOperation({ summary: 'Crear una categoría' })
  @ApiResponse({ status: 201, description: 'Categoría creada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Categoría duplicada' })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene permisos para realizar esta operación',
  })
  create(@Body() dto: CreateCategoriaDto) {
    return this.categoriasService.create(dto);
  }

  /**
   * GET /categorias
   * Lista todas las categorías registradas.
   * Disponible para usuarios autenticados.
   */
  @Get()
  @ApiOperation({ summary: 'Listar todas las categorías' })
  @ApiResponse({ status: 200, description: 'Listado de categorías' })
  findAll() {
    return this.categoriasService.findAll();
  }

  /**
   * GET /categorias/:id
   * Consulta una categoría mediante su identificador.
   * ParseIntPipe valida que el ID sea un número entero.
   */
  @Get(':id')
  @ApiOperation({ summary: 'Consultar una categoría por ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Categoría encontrada' })
  @ApiResponse({ status: 400, description: 'ID inválido' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.categoriasService.findOne(id);
  }

  /**
   * PATCH /categorias/:id
   * Actualiza los datos de una categoría existente.
   * Operación exclusiva del administrador.
   */
  @Roles(Rol.ADMIN)
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar una categoría' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Categoría actualizada' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  @ApiResponse({ status: 409, description: 'Nombre duplicado' })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene permisos para realizar esta operación',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoriaDto,
  ) {
    return this.categoriasService.update(id, dto);
  }

  /**
   * DELETE /categorias/:id
   * Elimina una categoría existente.
   * Operación exclusiva del administrador.
   */
  @Roles(Rol.ADMIN)
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar una categoría' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Categoría eliminada' })
  @ApiResponse({ status: 400, description: 'ID inválido' })
  @ApiResponse({ status: 404, description: 'Categoría no encontrada' })
  @ApiResponse({ status: 409, description: 'Existen registros relacionados' })
  @ApiForbiddenResponse({
    description: 'El usuario no tiene permisos para realizar esta operación',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.categoriasService.remove(id);
  }
}
