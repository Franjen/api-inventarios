import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

/**
 * DTO para validar las credenciales de inicio de sesión.
 *
 * Será utilizado por Flutter, Bruno y Swagger.
 */
export class LoginDto {
  // Normaliza el correo antes de buscarlo en PostgreSQL.
  @ApiProperty({
    example: 'bodeguero@inventario.local',
    description: 'Correo electrónico registrado',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email!: string;

  // Contraseña que será comparada con el hash almacenado.
  @ApiProperty({
    example: 'Inventario2027*',
    description: 'Contraseña del usuario',
    format: 'password',
    writeOnly: true,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password!: string;
}
