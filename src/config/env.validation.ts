import { plainToInstance, Transform } from 'class-transformer';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsInt,
  IsEmail,
  IsIn,
  Min,
  Max,
  MinLength,
  Matches,
  validateSync,
} from 'class-validator';

/**
 * Define las variables de entorno necesarias
 * para ejecutar la API de Inventario Tecnológico.
 */
export class VariablesEntorno {
  // Cadena de conexión obligatoria a PostgreSQL.
  @IsString()
  @IsNotEmpty()
  @Matches(/^postgres(?:ql)?:\/\/\S+$/, {
    message: 'DATABASE_URL debe ser una URL de PostgreSQL válida',
  })
  DATABASE_URL!: string;

  // Clave utilizada para firmar los tokens JWT.
  @IsString()
  @MinLength(16)
  @Matches(/\S/, {
    message: 'JWT_SECRET no puede contener únicamente espacios',
  })
  JWT_SECRET!: string;

  // Tiempo de expiración del token expresado en segundos.
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(60)
  JWT_EXPIRES_IN_SECONDS = 28800;

  // Puerto HTTP utilizado por la aplicación.
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  // Correo opcional del administrador inicial.
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsEmail()
  ADMIN_EMAIL?: string;

  // Contraseña opcional del administrador inicial.
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsString()
  @MinLength(8)
  ADMIN_PASSWORD?: string;

  // Orígenes autorizados mediante CORS.
  @IsOptional()
  @IsString()
  CORS_ORIGIN = '';

  // Determina si existe un proxy inverso autorizado.
  @IsIn(['0', '1'])
  TRUST_PROXY = '0';
}

/**
 * Valida la configuración antes de iniciar NestJS.
 *
 * Si existe una variable incorrecta, detiene el arranque
 * sin exponer contraseñas ni claves secretas.
 */
export function validarEntorno(
  configuracion: Record<string, unknown>,
): VariablesEntorno {
  const entorno = plainToInstance(VariablesEntorno, configuracion, {
    enableImplicitConversion: false,
  });

  const errores = validateSync(entorno, {
    skipMissingProperties: false,
    validationError: {
      target: false,
      value: false,
    },
  });

  // Comprueba que las credenciales administrativas
  // se proporcionen juntas o permanezcan deshabilitadas.
  const credencialesIncompletas =
    Boolean(entorno.ADMIN_EMAIL) !== Boolean(entorno.ADMIN_PASSWORD);

  // Comprueba la estructura de la conexión PostgreSQL.
  let conexionInvalida = false;

  try {
    const url = new URL(entorno.DATABASE_URL);

    conexionInvalida =
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !url.hostname ||
      !url.username ||
      url.pathname.length <= 1;
  } catch {
    conexionInvalida = true;
  }

  const variablesInvalidas = errores.map((error) => error.property);

  if (credencialesIncompletas) {
    variablesInvalidas.push('ADMIN_EMAIL', 'ADMIN_PASSWORD');
  }

  if (conexionInvalida) {
    variablesInvalidas.push('DATABASE_URL');
  }

  if (variablesInvalidas.length > 0) {
    throw new Error(
      `Configuración de entorno inválida: ${[
        ...new Set(variablesInvalidas),
      ].join(', ')}`,
    );
  }

  return entorno;
}
