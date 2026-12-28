import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { APP_GUARD } from '@nestjs/core';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { RolesGuard } from './guards/roles.guard';

/**
 * Centraliza la autenticación y autorización de la API.
 */
@Module({
  imports: [
    ConfigModule,

    // Configura JWT utilizando las variables de entorno.
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],

      useFactory: (config: ConfigService) => {
        const secret = config.getOrThrow<string>('JWT_SECRET');

        const expiresIn = Number(
          config.get<string>('JWT_EXPIRES_IN_SECONDS', '28800'),
        );

        if (secret.length < 16) {
          throw new Error('JWT_SECRET demasiado corto');
        }

        if (!Number.isSafeInteger(expiresIn) || expiresIn < 60) {
          throw new Error('Expiración JWT inválida');
        }

        return {
          secret,
          signOptions: {
            algorithm: 'HS256',
            expiresIn,
          },
        };
      },
    }),
  ],

  controllers: [AuthController],

  providers: [
    AuthService,

    // Primero verifica la identidad del usuario.
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },

    // Después comprueba sus permisos.
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],

  exports: [AuthService, JwtModule],
})
export class AuthModule {}
