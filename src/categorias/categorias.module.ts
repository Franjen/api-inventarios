
import { Module } from '@nestjs/common';

import { CategoriasService } from './categorias.service';
import { CategoriasController } from './categorias.controller';

/**
 * Módulo encargado de agrupar el controlador
 * y el servicio de categorías del inventario.
 *
 * PrismaService está disponible mediante PrismaModule,
 * registrado globalmente en la aplicación.
 */
@Module({
  providers: [CategoriasService],
  controllers: [CategoriasController],
})
export class CategoriasModule {}
