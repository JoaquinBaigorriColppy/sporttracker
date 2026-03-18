import { IsEmail, IsString, MinLength, MaxLength } from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO de Login
 *
 * SEGURIDAD:
 * - @IsEmail() valida formato de email (regex RFC compliant)
 * - @Transform(trim + lowercase) normaliza el email antes de buscar en DB
 *   Esto evita que "User@Mail.com" y "user@mail.com" sean cuentas diferentes
 * - MaxLength previene payloads excesivamente grandes (DoS)
 * - MinLength en password evita intentos con strings vacios
 */
export class LoginDto {
  @IsEmail({}, { message: 'Email invalido' })
  @MaxLength(254) // Maximo segun RFC 5321
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  email: string;

  @IsString()
  @MinLength(1, { message: 'La contrasena es requerida' })
  @MaxLength(128)
  password: string;
}
