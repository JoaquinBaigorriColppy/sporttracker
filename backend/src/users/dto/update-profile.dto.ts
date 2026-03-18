import {
  IsString,
  IsOptional,
  MaxLength,
  IsInt,
  Min,
  Max,
  IsArray,
  IsEnum,
} from 'class-validator';

/**
 * DTO (Data Transfer Object) para actualizar perfil.
 *
 * SEGURIDAD - class-validator:
 * Cada decorador valida el campo ANTES de que llegue al controlador.
 * Si alguien manda un campo invalido (ej: yearsExperience: 999), NestJS
 * devuelve 400 Bad Request automaticamente, sin tocar la DB.
 *
 * Los decoradores @IsOptional() permiten actualizar solo los campos que cambiaron
 * (PATCH parcial). No es obligatorio mandar todos.
 *
 * Gracias a whitelist: true en el ValidationPipe global (main.ts),
 * cualquier campo que NO tenga decorador aqui es ELIMINADO automaticamente.
 * Esto previene que alguien mande { id: "otro-uuid" } para cambiar su ID.
 */

enum Sport {
  RUNNING = 'running',
  CYCLING = 'cycling',
  SWIMMING = 'swimming',
  DUATHLON = 'duathlon',
  TRIATHLON = 'triathlon',
}

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  alias?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  yearsExperience?: number;

  @IsOptional()
  @IsArray()
  @IsEnum(Sport, { each: true })
  preferredSports?: Sport[];
}
