import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';

import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';

import { MovimientosService } from './movimientos.service';
import { CreateMovimientoDto } from './dto/create-movimiento.dto';
import { QueryMovimientoDto } from './dto/query-movimiento.dto';

import { ApiBearerAuth } from '@nestjs/swagger';

/**
 * Controlador REST encargado de registrar y consultar
 * los movimientos del inventario tecnológico.
 *
 * Los movimientos son registros históricos.
 * Por seguridad, no pueden modificarse ni eliminarse.
 */
@ApiTags('Movimientos')
@ApiBearerAuth()
@Controller('movimientos')
export class MovimientosController {
  constructor(
    @Inject(MovimientosService)
    private readonly movimientosService: MovimientosService,
  ) {}

  // POST /movimientos: registra una entrada o salida.
  @Post()
  @ApiOperation({
    summary: 'Registrar una entrada o salida de inventario',
    description:
      'Registra el movimiento y actualiza el stock dentro de una misma transacción.',
  })
  @ApiResponse({
    status: 201,
    description: 'Movimiento registrado correctamente',
  })
  @ApiResponse({
    status: 400,
    description: 'Datos de entrada inválidos',
  })
  @ApiResponse({
    status: 404,
    description: 'Producto no encontrado',
  })
  @ApiResponse({
    status: 409,
    description: 'Stock insuficiente o límite de stock superado',
  })
  @ApiResponse({
    status: 503,
    description: 'Servicio transaccional temporalmente no disponible',
  })
  create(@Body() dto: CreateMovimientoDto) {
    return this.movimientosService.create(dto);
  }

  // GET /movimientos: consulta el historial de movimientos.
  @Get()
  @ApiOperation({
    summary: 'Listar movimientos con paginación y filtros',
  })
  @ApiResponse({
    status: 200,
    description: 'Historial paginado de movimientos',
  })
  @ApiResponse({
    status: 400,
    description: 'Parámetros de consulta inválidos',
  })
  findAll(@Query() query: QueryMovimientoDto) {
    return this.movimientosService.findAll(query);
  }

  // GET /movimientos/:id: consulta un movimiento específico.
  @Get(':id')
  @ApiOperation({
    summary: 'Consultar un movimiento por su ID',
  })
  @ApiParam({
    name: 'id',
    type: Number,
    example: 1,
  })
  @ApiResponse({
    status: 200,
    description: 'Movimiento encontrado',
  })
  @ApiResponse({
    status: 400,
    description: 'Identificador inválido',
  })
  @ApiResponse({
    status: 404,
    description: 'Movimiento no encontrado',
  })
  findOne(@Param('id', ParseIntPipe) id: number) {
    // Evita identificadores fuera del rango de PostgreSQL INT.
    if (id < 1 || id > 2147483647) {
      throw new BadRequestException(
        'El identificador debe ser un entero positivo válido',
      );
    }

    return this.movimientosService.findOne(id);
  }
}
