import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';

import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { CategoriasModule } from './categorias/categorias.module';
import { ProductosModule } from './productos/productos.module';
import { MovimientosModule } from './movimientos/movimientos.module';
import { AuthModule } from './auth/auth.module';

import { validarEntorno } from './config/env.validation';

/**
 * Módulo principal de la API de Inventario Tecnológico.
 *
 * Centraliza la configuración, seguridad y módulos
 * que conforman la aplicación.
 */
@Module({
  imports: [
    // Carga y valida las variables antes de iniciar la API.
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validarEntorno,
    }),

    // Limita las solicitudes para prevenir abusos.
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),

    // Administra la conexión con Supabase.
    PrismaModule,

    // Verifica el estado de la API.
    HealthModule,

    // Gestiona las categorías.
    CategoriasModule,

    // Gestiona los productos tecnológicos.
    ProductosModule,

    // Gestiona las entradas y salidas de inventario.
    MovimientosModule,

    // Gestiona la autenticación y los roles.
    AuthModule,
  ],

  controllers: [AppController],

  providers: [
    AppService,

    // Aplica el límite de solicitudes globalmente.
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
