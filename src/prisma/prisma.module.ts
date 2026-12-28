import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

/**
 * Módulo global de acceso a la base de datos.
 *
 * Permite utilizar PrismaService desde los diferentes
 * módulos del Inventario Tecnológico.
 */
@Global()
@Module({
  // Registra el servicio de conexión.
  providers: [PrismaService],

  // Permite utilizar el servicio en otros módulos.
  exports: [PrismaService],
})
export class PrismaModule {}
