import { IsOptional, IsString, IsInt, IsIn, Min, MaxLength } from 'class-validator';

export class UpdateResultDto {
  @IsOptional()
  @IsString()
  @IsIn(['signed_up', 'confirmed', 'completed', 'dns', 'dnf'])
  status?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  resultTimeSeconds?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  resultPosition?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}
