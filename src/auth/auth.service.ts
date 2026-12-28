import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  Logger,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';

import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { Rol } from '../generated/prisma/enums';

import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import type { JwtPayload } from './interfaces/jwt-payload.interface';

/**
 * Campos públicos del usuario.
 *
 * Excluye passwordHash para evitar exponer información sensible.
 */
const USUARIO_PUBLICO = {
  id: true,
  email: true,
  nombre: true,
  rol: true,
  createdAt: true,
  updatedAt: true,
} as const;

/**
 * Gestiona el registro, inicio de sesión y autenticación
 * de los usuarios del inventario tecnológico.
 */
@Injectable()
export class AuthService implements OnModuleInit {
  private readonly logger = new Logger(AuthService.name);

  // Factor de trabajo utilizado para generar hashes.
  private readonly saltRounds = 12;

  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,

    @Inject(JwtService)
    private readonly jwtService: JwtService,

    @Inject(ConfigService)
    private readonly config: ConfigService,
  ) {}

  /**
   * Crea el administrador inicial cuando arranca la aplicación.
   *
   * Las credenciales provienen de las variables de entorno.
   * No modifica usuarios existentes automáticamente.
   */
  async onModuleInit(): Promise<void> {
    const email = this.config.get<string>('ADMIN_EMAIL')?.trim().toLowerCase();

    const password = this.config.get<string>('ADMIN_PASSWORD');

    // Permite ejecutar entornos de testing sin administrador.
    if (!email && !password) {
      return;
    }

    if (!email || !password) {
      throw new Error('La configuración del administrador está incompleta');
    }

    if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
      throw new Error(
        'La contraseña del administrador no cumple los requisitos',
      );
    }

    const existente = await this.prisma.usuario.findUnique({
      where: { email },
      select: {
        id: true,
        rol: true,
      },
    });

    if (existente) {
      // Evita elevar privilegios de usuarios existentes.
      if (existente.rol !== Rol.ADMIN) {
        throw new Error('El correo del administrador pertenece a otro rol');
      }

      return;
    }

    const passwordHash = await bcrypt.hash(password, this.saltRounds);

    await this.prisma.usuario.create({
      data: {
        email,
        nombre: 'Administrador del Inventario',
        passwordHash,
        rol: Rol.ADMIN,
      },
      select: { id: true },
    });

    this.logger.log('Administrador inicial creado correctamente');
  }

  /**
   * Registra un nuevo usuario con rol BODEGUERO.
   */
  async register(dto: RegisterDto) {
    // bcrypt admite un máximo de 72 bytes de contraseña.
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new BadRequestException(
        'La contraseña no puede superar los 72 bytes',
      );
    }

    const passwordHash = await bcrypt.hash(dto.password, this.saltRounds);

    try {
      return await this.prisma.usuario.create({
        data: {
          email: dto.email,
          nombre: dto.nombre,
          passwordHash,
          rol: Rol.BODEGUERO,
        },
        select: USUARIO_PUBLICO,
      });
    } catch (error: unknown) {
      // Controla correos duplicados incluso en registros simultáneos.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('El correo electrónico ya está registrado');
      }

      throw error;
    }
  }

  /**
   * Verifica las credenciales y genera un token JWT.
   */
  async login(dto: LoginDto) {
    if (Buffer.byteLength(dto.password, 'utf8') > 72) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const usuario = await this.prisma.usuario.findUnique({
      where: { email: dto.email },
    });

    // Se utiliza un mensaje genérico para credenciales inválidas.
    if (!usuario) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    const passwordValida = await bcrypt.compare(
      dto.password,
      usuario.passwordHash,
    );

    if (!passwordValida) {
      throw new UnauthorizedException('Credenciales incorrectas');
    }

    // Información que será firmada dentro del token.
    const payload: JwtPayload = {
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    // Respuesta preparada para la aplicación Flutter.
    return {
      accessToken,
      tokenType: 'Bearer',
      usuario: {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        rol: usuario.rol,
      },
    };
  }

  /**
   * Devuelve el perfil público del usuario autenticado.
   */
  async me(usuarioId: number) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: USUARIO_PUBLICO,
    });

    if (!usuario) {
      throw new UnauthorizedException('Usuario no disponible');
    }

    return usuario;
  }
}
