import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ProductosModule } from './productos/productos.module';
import { MovimientosModule } from './movimientos/movimientos.module';
import { AuthModule } from './auth/auth.module';

/**
 * Módulo principal de la API de Inventario Tecnológico.
 *
 * Centraliza la configuración y los módulos
 * que conforman la aplicación.
 */
@Module({
  imports: [
    // Carga las variables de entorno del archivo .env.
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Administra la conexión con Supabase.
    PrismaModule,

    // Verifica el estado de la API.
    HealthModule,

    CategoriasModule,

    ProductosModule,

    MovimientosModule,

    AuthModule,
  ],

  controllers: [AppController],

  providers: [AppService],
})
export class AppModule {}
