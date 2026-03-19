import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { RaceCalendar } from './race-calendar.entity';

/**
 * Entidad RaceHistory - Mapea a la tabla "race_history" en PostgreSQL
 *
 * Registra las participaciones de un usuario en carreras.
 * Puede estar vinculada a un evento del calendario (raceCalendar) o ser independiente.
 *
 * El campo paceSeconds se calcula automaticamente al guardar:
 *   paceSeconds = timeSeconds / distance (segundos por km o milla)
 *
 * Los campos positionGeneral/positionCategory son opcionales y permiten
 * trackear el rendimiento relativo del usuario en cada carrera.
 */
@Entity('race_history')
export class RaceHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'uuid', nullable: true })
  raceCalendarId: string;

  @ManyToOne(() => RaceCalendar, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'raceCalendarId' })
  raceCalendar: RaceCalendar;

  /** Nombre de la carrera, ej: "Maraton de Buenos Aires 2025" */
  @Column({ type: 'varchar', length: 255 })
  raceName: string;

  /** Fecha en la que se corrio la carrera */
  @Column({ type: 'date' })
  raceDate: string;

  /** Deporte: running, cycling, swimming, duathlon, triathlon */
  @Column({ type: 'varchar', length: 50, default: 'running' })
  sport: string;

  /** Tipo de carrera: street, trail, cross, etc. */
  @Column({ type: 'varchar', length: 50, nullable: true })
  raceType: string;

  /** Distancia numerica, ej: 10, 21.1, 42.195 */
  @Column({ type: 'numeric' })
  distance: number;

  /** Unidad de la distancia: km, mi o m */
  @Column({ type: 'varchar', length: 10, default: 'km' })
  distanceUnit: string;

  /** Tiempo total en segundos (permite queries eficientes de comparacion) */
  @Column({ type: 'int' })
  timeSeconds: number;

  /** Ritmo en segundos por km/mi (calculado automaticamente al guardar) */
  @Column({ type: 'int', nullable: true })
  paceSeconds: number;

  /** Posicion general en la carrera */
  @Column({ type: 'int', nullable: true })
  positionGeneral: number;

  /** Posicion en la categoria del corredor */
  @Column({ type: 'int', nullable: true })
  positionCategory: number;

  /** Total de participantes en la carrera */
  @Column({ type: 'int', nullable: true })
  totalParticipants: number;

  /** Notas adicionales del usuario */
  @Column({ type: 'text', nullable: true })
  notes: string;

  /** Origen del registro: manual, excel, google_sheets */
  @Column({ type: 'varchar', length: 50, default: 'manual' })
  importedFrom: string;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
