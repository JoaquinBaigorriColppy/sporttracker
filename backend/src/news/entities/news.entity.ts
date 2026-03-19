import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

/**
 * Entidad NewsArticle - Cache de noticias scrapeadas/RSS
 *
 * Las noticias se obtienen de fuentes externas (RSS, scraping)
 * y se guardan en la DB como cache. Esto evita:
 * - Hacer requests a sitios externos en cada page load
 * - Depender de la disponibilidad de sitios externos
 * - Rate limiting de los sitios fuente
 *
 * Las noticias se actualizan periodicamente via cron job.
 */
@Entity('news_cache')
export class NewsArticle {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 500 })
  title: string;

  @Column({ type: 'text', nullable: true })
  summary: string;

  @Column({ type: 'text', unique: true })
  url: string;

  @Column({ type: 'text', nullable: true })
  imageUrl: string;

  @Column({ type: 'varchar', length: 100 })
  source: string;

  @Column({ type: 'varchar', length: 50, default: 'running' })
  sport: string;

  @Index()
  @Column({ type: 'timestamptz', nullable: true })
  publishedAt: Date;

  @CreateDateColumn({ type: 'timestamptz' })
  scrapedAt: Date;
}
