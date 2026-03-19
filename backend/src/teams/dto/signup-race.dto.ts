import { IsOptional, IsNumber, IsString, MaxLength } from 'class-validator';

export class SignupRaceDto {
  @IsOptional()
  @IsNumber()
  selectedDistance?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
