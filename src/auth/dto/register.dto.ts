import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

/**
 * DTO para registrar nuevos usuarios del inventario tecnológico.
 *
 * Por seguridad, no permite recibir el rol del usuario.
 * Todos los registros públicos tendrán el rol BODEGUERO.
 */
export class RegisterDto {
  // Correo electrónico utilizado para iniciar sesión.
  @ApiProperty({
    example: 'bodeguero@inventario.local',
    description: 'Correo electrónico único del usuario',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  // Nombre completo del usuario.
  @ApiProperty({
    example: 'Usuario de Bodega',
    description: 'Nombre completo del usuario',
    maxLength: 120,
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nombre!: string;

  // Contraseña que posteriormente será protegida con bcrypt.
  @ApiProperty({
    example: 'Inventario2027*',
    description: 'Contraseña del usuario',
    minLength: 8,
    maxLength: 72,
    format: 'password',
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
