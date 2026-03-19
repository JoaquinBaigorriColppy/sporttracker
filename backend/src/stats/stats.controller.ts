import {
  Controller,
  Get,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

/**
 * StatsController - Endpoints de estadisticas
 *
 * GET /api/stats/summary      -> Resumen general (total carreras, distancia, etc.)
 * GET /api/stats/records       -> Records personales por distancia/deporte
 * GET /api/stats/progression   -> Progresion de tiempos para una distancia
 *
 * Todos los endpoints requieren autenticacion JWT.
 * Las estadisticas se calculan dinamicamente desde race_history.
 */
@Controller('stats')
@UseGuards(JwtAuthGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('summary')
  async getSummary(@Request() req: { user: { id: string } }) {
    return this.statsService.getSummary(req.user.id);
  }

  @Get('records')
  async getRecords(
    @Request() req: { user: { id: string } },
    @Query('sport') sport?: string,
  ) {
    return this.statsService.getPersonalRecords(req.user.id, sport);
  }

  @Get('progression')
  async getProgression(
    @Request() req: { user: { id: string } },
    @Query('distance') distance: string,
    @Query('sport') sport?: string,
  ) {
    return this.statsService.getProgression(
      req.user.id,
      parseFloat(distance),
      sport,
    );
  }
}
