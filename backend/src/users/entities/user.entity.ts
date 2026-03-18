import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

/**
 * Entidad User - Mapea a la tabla "users" en PostgreSQL
 *
 * Cada decorador de TypeORM define una columna:
 * - @PrimaryGeneratedColumn('uuid') -> genera un UUID v4 automatico (no es secuencial,
 *   por lo que no se puede adivinar el ID del siguiente usuario)
 * - @Column({ select: false }) en passwordHash -> NUNCA se incluye en queries por defecto.
 *   Hay que pedirlo explicitamente con .addSelect('user.passwordHash').
 *   Esto previene que el hash se envie accidentalmente al frontend.
 */
@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  /**
   * SEGURIDAD: select: false
   * El hash del password NUNCA se carga por defecto en las queries.
   * Solo se carga explicitamente cuando es necesario (login).
   * Esto es una capa extra de proteccion: incluso si el dev se olvida
   * de excluirlo en la respuesta, TypeORM ya lo excluyo de la query.
   */
  @Column({ type: 'varchar', length: 255, select: false })
  passwordHash: string;

  @Column({ type: 'varchar', length: 100 })
  firstName: string;

  @Column({ type: 'varchar', length: 100 })
  lastName: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  alias: string;

  @Column({ type: 'text', nullable: true })
  avatarUrl: string;

  @Column({ type: 'text', nullable: true })
  bio: string;

  @Column({ type: 'int', default: 0 })
  yearsExperience: number;

  /**
   * PostgreSQL soporta arrays nativos.
   * Guardamos los deportes como un array de strings: ['running', 'cycling']
   * Esto es mas eficiente que una tabla pivot para una lista corta y fija.
   */
  @Column({ type: 'text', array: true, default: '{running}' })
  preferredSports: string[];

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
