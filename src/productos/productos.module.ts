
import { Module } from '@nestjs/common';
import { ProductosController } from './productos.controller';
import { ProductosService } from './productos.service';

/**
 * Módulo encargado de agrupar las funcionalidades
 * relacionadas con los productos del inventario tecnológico.
 */
@Module({
  // Controlador que recibe las peticiones HTTP.
  controllers: [ProductosController],

  // Servicio que contiene la lógica de negocio.
  providers: [ProductosService],
})
export class ProductosModule {}
