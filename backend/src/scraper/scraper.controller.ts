import { Controller, Post } from '@nestjs/common';
import { ScraperService } from './scraper.service';

/**
 * ScraperController - Endpoint para forzar scraping manual
 *
 * POST /api/scraper/run -> Ejecuta scraping de todos los sitios
 *
 * En produccion esto deberia estar protegido con un guard de admin.
 * Por ahora es publico para facilitar el testing.
 */
@Controller('scraper')
export class ScraperController {
  constructor(private scraperService: ScraperService) {}

  @Post('run')
  async run() {
    return this.scraperService.scrapeNow();
  }
}
