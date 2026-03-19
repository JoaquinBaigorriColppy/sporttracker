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

/**
 * Entidad RaceCalendar - Mapea a la tabla "races_calendar" en PostgreSQL
 *
 * Representa carreras/eventos deportivos disponibles en el calendario.
 * Pueden ser creadas manualmente por usuarios o importadas desde fuentes externas
 * (clubdecorredores, sportfacilities, etc.).
 *
 * El campo distances es JSONB: permite guardar multiples distancias por evento.
 * Ejemplo: [{ distance: 10, unit: 'km', label: '10K' }, { distance: 21.1, unit: 'km', label: 'Media Maraton' }]
 */
@Entity('races_calendar')
export class RaceCalendar {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'date' })
  eventDate: string;

  @Column({ type: 'varchar', length: 50 })
  raceType: string;

  @Column({ type: 'varchar', length: 50 })
  sportCategory: string;

  @Column({ type: 'jsonb' })
  distances: { distance: number; unit: string; label: string }[];

  @Column({ type: 'varchar', length: 255 })
  location: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  province: string;

  @Column({ type: 'varchar', length: 100, default: 'Argentina' })
  country: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  externalUrl: string;

  @Column({ type: 'varchar', length: 50, default: 'manual' })
  source: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  sourceId: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'created_by' })
  createdBy: User;

  @Column({ type: 'boolean', default: true })
  isPublic: boolean;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
