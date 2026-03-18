import {
  IsEmail,
  IsString,
  MinLength,
  MaxLength,
  Matches,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO de Registro
 *
 * SEGURIDAD:
 * - Password minimo 8 caracteres (recomendacion OWASP)
 * - @Matches en firstName/lastName: solo permite letras, espacios y caracteres
 *   acentuados. Previene inyeccion de HTML/scripts en campos de nombre.
 *   Regex: ^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s]+$ -> solo letras latinas + acentos
 * - @Transform(trim) elimina espacios al inicio y final
 * - MaxLength en todos los campos previene payloads grandes
 */
export class RegisterDto {
  @IsEmail({}, { message: 'Email invalido' })
  @MaxLength(254)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  email: string;

  @IsString()
  @MinLength(8, { message: 'La contrasena debe tener al menos 8 caracteres' })
  @MaxLength(128, { message: 'La contrasena es demasiado larga' })
  password: string;

  @IsString()
  @MinLength(1, { message: 'El nombre es requerido' })
  @MaxLength(100)
  @Matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/, {
    message: 'El nombre solo puede contener letras',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  firstName: string;

  @IsString()
  @MinLength(1, { message: 'El apellido es requerido' })
  @MaxLength(100)
  @Matches(/^[a-zA-ZáéíóúÁÉÍÓÚñÑüÜ\s'-]+$/, {
    message: 'El apellido solo puede contener letras',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  lastName: string;
}
