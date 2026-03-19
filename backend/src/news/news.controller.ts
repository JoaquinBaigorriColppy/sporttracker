import { Controller, Get, Post, Query } from '@nestjs/common';

import { NewsService } from './news.service';

/**
 * NewsController - Endpoints de noticias
 *
 * GET /api/news          -> Lista de noticias (paginadas, filtro por deporte)
 * POST /api/news/refresh -> Fuerza actualizacion de feeds (para testing/admin)
 *
 * Las noticias son publicas: no requieren autenticacion.
 * Cualquier usuario (incluso no logueado) puede verlas.
 */
@Controller('news')
export class NewsController {
  constructor(private newsService: NewsService) {}

  @Get()
  async findAll(
    @Query('sport') sport?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.newsService.findAll({
      sport,
      limit: limit ? parseInt(limit, 10) : undefined,
      offset: offset ? parseInt(offset, 10) : undefined,
    });
  }

  @Post('refresh')
  async refresh() {
    return this.newsService.refreshNow();
  }
}
