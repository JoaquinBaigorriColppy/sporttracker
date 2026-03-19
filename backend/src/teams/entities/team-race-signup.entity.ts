import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Unique,
} from 'typeorm';
import { Team } from './team.entity';
import { User } from '../../users/entities/user.entity';
import { RaceCalendar } from '../../races/entities/race-calendar.entity';

/**
 * Entidad TeamRaceSignup - Mapea a la tabla "team_race_signups" en PostgreSQL
 *
 * Registra la inscripcion de un miembro de equipo a una carrera del calendario.
 * Permite trackear el estado (inscrito, confirmado, completado, DNS, DNF)
 * y guardar los resultados post-carrera (tiempo, posicion).
 *
 * La constraint UNIQUE en (team, raceCalendar, user) previene inscripciones duplicadas
 * del mismo usuario a la misma carrera dentro del mismo equipo.
 */
@Entity('team_race_signups')
@Unique(['team', 'raceCalendar', 'user'])
export class TeamRaceSignup {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Team, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @ManyToOne(() => RaceCalendar, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'race_calendar_id' })
  raceCalendar: RaceCalendar;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'numeric', nullable: true })
  selectedDistance: number;

  @Column({ type: 'varchar', length: 20, default: 'signed_up' })
  status: string;

  @Column({ type: 'int', nullable: true })
  resultTimeSeconds: number;

  @Column({ type: 'int', nullable: true })
  resultPosition: number;

  @Column({ type: 'text', nullable: true })
  notes: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
