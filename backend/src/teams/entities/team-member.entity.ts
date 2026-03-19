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

/**
 * Entidad TeamMember - Mapea a la tabla "team_members" en PostgreSQL
 *
 * Representa la relacion entre un usuario y un equipo.
 * Un usuario puede ser 'admin' (creador o promovido) o 'member'.
 * La constraint UNIQUE en (team, user) previene duplicados.
 */
@Entity('team_members')
@Unique(['team', 'user'])
export class TeamMember {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => Team, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'team_id' })
  team: Team;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', length: 20, default: 'member' })
  role: string;

  @CreateDateColumn({ type: 'timestamptz' })
  joinedAt: Date;
}
