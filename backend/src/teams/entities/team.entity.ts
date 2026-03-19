import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

/**
 * Entidad Team - Mapea a la tabla "teams" en PostgreSQL
 *
 * Representa un equipo/grupo de usuarios que pueden inscribirse juntos a carreras,
 * compartir resultados y coordinarse para eventos.
 *
 * El inviteCode es un codigo unico de 8 caracteres que se genera al crear el equipo.
 * Se usa para que otros usuarios puedan unirse sin necesidad de buscar el equipo.
 */
@Entity('teams')
export class Team {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  avatarUrl: string;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ type: 'varchar', length: 20, unique: true })
  inviteCode: string;

  @Column({ type: 'boolean', default: true })
  isPublic: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
