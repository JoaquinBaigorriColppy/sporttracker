import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import RssParser from 'rss-parser';
import { NewsArticle } from './entities/news.entity';

/**
 * NewsService - Obtiene y cachea noticias deportivas
 *
 * FUENTES DE NOTICIAS:
 * Usamos feeds RSS de sitios de running/deporte en español.
 * RSS es un formato XML estandar que la mayoria de blogs y portales
 * de noticias ofrecen. Es mas confiable que scraping HTML porque:
 * - El formato es estable (no cambia si rediseñan el sitio)
 * - Es publico e intencionado (no violamos ToS)
 * - Contiene metadata (titulo, resumen, fecha, imagen)
 *
 * CRON JOB:
 * Cada 6 horas se ejecuta fetchAllFeeds() automaticamente.
 * Esto usa @nestjs/schedule con la expresion cron "0 *\/6 * * *"
 * (minuto 0 de cada 6ta hora).
 *
 * DEDUPLICACION:
 * Antes de insertar una noticia, verificamos si ya existe por URL.
 * Si existe, la saltamos. Esto evita duplicados.
 */

interface RssFeed {
  url: string;
  source: string;
  sport: string;
}

/**
 * Feeds RSS de deportes/running en español.
 * Algunos son feeds genéricos de deportes que filtramos.
 */
const RSS_FEEDS: RssFeed[] = [
  // Running/atletismo
  {
    url: 'https://www.runnersworld.com/es/rss/all.xml/',
    source: "Runner's World España",
    sport: 'running',
  },
  {
    url: 'https://www.sport.es/es/rss/atletismo/rss.xml',
    source: 'Sport.es - Atletismo',
    sport: 'running',
  },
  {
    url: 'https://www.marca.com/rss/atletismo.xml',
    source: 'Marca - Atletismo',
    sport: 'running',
  },
  // Ciclismo
  {
    url: 'https://www.marca.com/rss/ciclismo.xml',
    source: 'Marca - Ciclismo',
    sport: 'cycling',
  },
  // Natacion
  {
    url: 'https://www.sport.es/es/rss/natacion/rss.xml',
    source: 'Sport.es - Natacion',
    sport: 'swimming',
  },
];

@Injectable()
export class NewsService {
  private readonly logger = new Logger(NewsService.name);
  private readonly parser = new RssParser({
    timeout: 10000,
    headers: {
      'User-Agent':
        'SportTracker/1.0 (RSS Reader; +https://sporttracker.app)',
    },
  });

  constructor(
    @InjectRepository(NewsArticle)
    private newsRepository: Repository<NewsArticle>,
  ) {}

  /**
   * Obtiene noticias cacheadas de la DB.
   * Ordenadas por fecha de publicacion descendente.
   */
  async findAll(options?: {
    sport?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ articles: NewsArticle[]; total: number }> {
    const qb = this.newsRepository
      .createQueryBuilder('news')
      .orderBy('news.publishedAt', 'DESC');

    if (options?.sport) {
      qb.where('news.sport = :sport', { sport: options.sport });
    }

    const limit = options?.limit || 20;
    const offset = options?.offset || 0;

    qb.take(limit).skip(offset);

    const [articles, total] = await qb.getManyAndCount();
    return { articles, total };
  }

  /**
   * Cron job: cada 6 horas, refresca las noticias de todos los feeds.
   * Tambien se ejecuta al arrancar el server (onModuleInit).
   */
  @Cron(CronExpression.EVERY_6_HOURS)
  async fetchAllFeeds(): Promise<void> {
    this.logger.log('Iniciando actualizacion de noticias...');
    let totalNew = 0;

    for (const feed of RSS_FEEDS) {
      try {
        const count = await this.fetchFeed(feed);
        totalNew += count;
      } catch (error) {
        this.logger.warn(
          `Error al obtener feed ${feed.source}: ${error instanceof Error ? error.message : error}`,
        );
      }
    }

    this.logger.log(`Actualizacion completada. ${totalNew} noticias nuevas.`);
  }

  /**
   * Obtiene y procesa un feed RSS individual.
   * Retorna la cantidad de noticias nuevas insertadas.
   */
  async fetchFeed(feed: RssFeed): Promise<number> {
    let parsed;
    try {
      parsed = await this.parser.parseURL(feed.url);
    } catch (error) {
      this.logger.warn(
        `No se pudo parsear ${feed.url}: ${error instanceof Error ? error.message : error}`,
      );
      return 0;
    }

    let newCount = 0;

    for (const item of parsed.items?.slice(0, 15) || []) {
      if (!item.link || !item.title) continue;

      // Verificar si ya existe por URL
      const exists = await this.newsRepository.findOne({
        where: { url: item.link },
      });
      if (exists) continue;

      // Extraer imagen del contenido si existe
      let imageUrl: string | null = null;
      const content = item['content:encoded'] || item.content || '';
      const imgMatch = content.match(/<img[^>]+src="([^"]+)"/);
      if (imgMatch) {
        imageUrl = imgMatch[1];
      }
      // Tambien puede venir en enclosure o media
      if (!imageUrl && item.enclosure?.url) {
        imageUrl = item.enclosure.url;
      }

      // Crear resumen limpio (sin HTML)
      let summary = item.contentSnippet || item.summary || '';
      summary = summary.replace(/<[^>]*>/g, '').trim();
      if (summary.length > 300) {
        summary = summary.substring(0, 297) + '...';
      }

      const article = this.newsRepository.create({
        title: item.title.trim(),
        summary: summary || undefined,
        url: item.link,
        imageUrl: imageUrl || undefined,
        source: feed.source,
        sport: feed.sport,
        publishedAt: item.isoDate ? new Date(item.isoDate) : new Date(),
      });

      try {
        await this.newsRepository.save(article);
        newCount++;
      } catch (error) {
        // Unique constraint violation = ya existe, seguimos
        if (
          error instanceof Error &&
          error.message.includes('duplicate key')
        ) {
          continue;
        }
        throw error;
      }
    }

    return newCount;
  }

  /**
   * Fuerza una actualizacion manual de todos los feeds.
   * Util para el admin o testing.
   */
  async refreshNow(): Promise<{ newArticles: number }> {
    await this.fetchAllFeeds();
    const total = await this.newsRepository.count();
    return { newArticles: total };
  }

  /**
   * Limpia noticias antiguas (mas de 30 dias).
   * Se ejecuta una vez al dia.
   */
  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async cleanOldNews(): Promise<void> {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const result = await this.newsRepository
      .createQueryBuilder()
      .delete()
      .where('publishedAt < :date', { date: thirtyDaysAgo })
      .execute();

    if (result.affected && result.affected > 0) {
      this.logger.log(`Limpieza: ${result.affected} noticias antiguas eliminadas.`);
    }
  }
}
