import { IsString, Length } from 'class-validator';

export class JoinTeamDto {
  @IsString()
  @Length(8, 8)
  inviteCode: string;
}
