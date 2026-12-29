import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';

import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';

import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { Throttle } from '@nestjs/throttler';

import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

/**
 * Endpoints relacionados con la autenticación de usuarios.
 */
@ApiTags('Autenticación')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService)
    private readonly authService: AuthService,
  ) {}

  /**
   * Registro público de usuarios BODEGUERO.
   */
  @Public()
  // Limita los registros para prevenir la creación masiva de cuentas.
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('register')
  @ApiResponse({
    status: 429,
    description: 'Demasiadas solicitudes de registro',
  })
  @ApiOperation({ summary: 'Registrar un usuario' })
  @ApiResponse({ status: 201, description: 'Usuario registrado' })
  @ApiResponse({ status: 400, description: 'Datos inválidos' })
  @ApiResponse({ status: 409, description: 'Correo duplicado' })
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  /**
   * Inicio de sesión y generación del token JWT.
   */
  @Public()
  // Limita los intentos de inicio de sesión.
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  @ApiResponse({
    status: 429,
    description: 'Demasiados intentos de inicio de sesión',
  })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Iniciar sesión' })
  @ApiResponse({ status: 200, description: 'Autenticación correcta' })
  @ApiResponse({ status: 401, description: 'Credenciales incorrectas' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  /**
   * Consulta el perfil del usuario autenticado.
   */
  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Consultar mi perfil' })
  @ApiResponse({ status: 200, description: 'Perfil del usuario' })
  @ApiResponse({ status: 401, description: 'No autenticado' })
  me(@CurrentUser() usuario: JwtPayload) {
    return this.authService.me(usuario.sub);
  }
}
