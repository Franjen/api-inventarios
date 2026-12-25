
import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';

import { ProductosService } from './productos.service';
import { CreateProductoDto } from './dto/create-producto.dto';
import { UpdateProductoDto } from './dto/update-producto.dto';
import { QueryProductoDto } from './dto/query-producto.dto';

/**
 * Controlador REST encargado de exponer
 * las operaciones del inventario de productos tecnológicos.
 */
@ApiTags('Productos')
@Controller('productos')
export class ProductosController {
  constructor(
    @Inject(ProductosService)
    private readonly productosService: ProductosService,
  ) {}

  // POST /productos: registra un producto nuevo.
  @Post()
  @ApiOperation({
    summary: 'Registrar un producto tecnológico',
  })
  @ApiResponse({
    status: 201,
    description: 'Producto registrado correctamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos',
  })
  @ApiResponse({
    status: 409,
    description: 'SKU duplicado o categoría inválida',
  })
  create(@Body() dto: CreateProductoDto) {
    return this.productosService.create(dto);
  }

  // GET /productos: consulta productos con paginación y filtros.
  @Get()
  @ApiOperation({
    summary: 'Listar productos con paginación y filtros',
  })
  @ApiResponse({
    status: 200,
    description: 'Listado paginado de productos',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de consulta inválidos',
  })
  findAll(@Query() query: QueryProductoDto) {
    return this.productosService.findAll(query);
  }

  // GET /productos/:id: consulta un producto específico.
  @Get(':id')
  @ApiOperation({
    summary: 'Consultar un producto por su ID',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Producto encontrado',
  })
  @ApiResponse({
    status: 400,
    description: 'Identificador inválido',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.findOne(id);
  }

  // PATCH /productos/:id: actualiza los datos de un producto.
  @Patch(':id')
  @ApiOperation({
    summary: 'Actualizar un producto tecnológico',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Producto actualizado correctamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos inválidos',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflicto con los datos registrados',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductoDto,
  ) {
    return this.productosService.update(id, dto);
  }

  // DELETE /productos/:id: elimina un producto.
  @Delete(':id')
  @ApiOperation({
    summary: 'Eliminar un producto tecnológico',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Producto eliminado correctamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Identificador inválido',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado',
  })
  @ApiResponse({
    status: 409,
    description: 'El producto tiene registros relacionados',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.productosService.remove(id);
  }
}
