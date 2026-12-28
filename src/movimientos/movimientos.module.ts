
import { Module } from '@nestjs/common';
import { MovimientosService } from './movimientos.service';
import { MovimientosController } from './movimientos.controller';

/**
 * Módulo encargado de gestionar las entradas y salidas
 * del inventario tecnológico.
 */
@Module({
  // Controlador encargado de recibir las peticiones HTTP.
  controllers: [MovimientosController],

  // Servicio encargado de la lógica transaccional.
  providers: [MovimientosService],
})
export class MovimientosModule {}
