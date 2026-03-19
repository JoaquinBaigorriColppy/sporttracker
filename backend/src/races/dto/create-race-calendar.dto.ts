import {
  IsString,
  IsDateString,
  IsIn,
  IsArray,
  IsOptional,
  IsBoolean,
  IsUrl,
  MaxLength,
  ValidateNested,
  IsNumber,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

/**
 * Sub-DTO para cada distancia del evento.
 * Ejemplo: { distance: 10, unit: 'km', label: '10K' }
 */
class DistanceDto {
  @IsNumber()
  distance: number;

  @IsString()
  @MaxLength(10)
  unit: string;

  @IsString()
  @MaxLength(100)
  label: string;
}

/**
 * DTO para crear un evento en el calendario de carreras.
 *
 * Validaciones:
 * - raceType y sportCategory restringidos a valores conocidos
 * - distances es un array de objetos validados individualmente
 * - externalUrl se valida como URL si se proporciona
 */
export class CreateRaceCalendarDto {
  @IsString()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name: string;

  @IsDateString({}, { message: 'eventDate debe ser una fecha valida (YYYY-MM-DD)' })
  eventDate: string;

  @IsString()
  @IsIn(['street', 'trail', 'cross', 'duathlon', 'cycling', 'swimming', 'triathlon'], {
    message: 'raceType debe ser: street, trail, cross, duathlon, cycling, swimming o triathlon',
  })
  raceType: string;

  @IsString()
  @IsIn(['running', 'cycling', 'swimming', 'duathlon', 'triathlon'], {
    message: 'sportCategory debe ser: running, cycling, swimming, duathlon o triathlon',
  })
  sportCategory: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => DistanceDto)
  distances: DistanceDto[];

  @IsString()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  location: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  province?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @IsOptional()
  @IsUrl({}, { message: 'externalUrl debe ser una URL valida' })
  externalUrl?: string;

  @IsOptional()
  @IsString()
  @IsIn(['manual', 'clubdecorredores', 'sportfacilities'])
  source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  sourceId?: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
