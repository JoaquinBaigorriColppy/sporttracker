import {
  IsString,
  IsDateString,
  IsOptional,
  IsNumber,
  IsInt,
  IsIn,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform } from 'class-transformer';

/**
 * DTO para registrar una participacion en una carrera.
 *
 * paceSeconds NO se recibe del frontend: se calcula automaticamente
 * en el servicio como timeSeconds / distance.
 */
export class CreateRaceHistoryDto {
  @IsOptional()
  @IsUUID('4', { message: 'raceCalendarId debe ser un UUID valido' })
  raceCalendarId?: string;

  @IsString()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  raceName: string;

  @IsDateString({}, { message: 'raceDate debe ser una fecha valida (YYYY-MM-DD)' })
  raceDate: string;

  @IsOptional()
  @IsString()
  @IsIn(['running', 'cycling', 'swimming', 'duathlon', 'triathlon'], {
    message: 'sport debe ser: running, cycling, swimming, duathlon o triathlon',
  })
  sport?: string;

  @IsOptional()
  @IsString()
  @IsIn(['street', 'trail', 'cross', 'duathlon', 'cycling', 'swimming', 'triathlon'], {
    message: 'raceType debe ser: street, trail, cross, duathlon, cycling, swimming o triathlon',
  })
  raceType?: string;

  @IsNumber({}, { message: 'distance debe ser un numero' })
  @Min(0.01, { message: 'distance debe ser mayor a 0' })
  distance: number;

  @IsOptional()
  @IsString()
  @IsIn(['km', 'mi', 'm'], { message: 'distanceUnit debe ser: km, mi o m' })
  distanceUnit?: string;

  @IsInt({ message: 'timeSeconds debe ser un numero entero' })
  @Min(1, { message: 'timeSeconds debe ser mayor a 0' })
  timeSeconds: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  positionGeneral?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  positionCategory?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  totalParticipants?: number;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  notes?: string;

  @IsOptional()
  @IsString()
  @IsIn(['manual', 'excel', 'google_sheets'])
  importedFrom?: string;
}
