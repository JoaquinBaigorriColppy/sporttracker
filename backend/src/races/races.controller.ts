import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  ParseUUIDPipe,
} from '@nestjs/common';
import { RacesService } from './races.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateRaceCalendarDto } from './dto/create-race-calendar.dto';
import { CreateRaceHistoryDto } from './dto/create-race-history.dto';

/**
 * RacesController - Endpoints REST para calendario de carreras e historial
 *
 * Calendario: los GET son publicos, POST/PATCH/DELETE requieren autenticacion.
 * Historial: TODOS los endpoints requieren autenticacion (datos privados del usuario).
 */
@Controller('races')
export class RacesController {
  constructor(private racesService: RacesService) {}

  // ─── CALENDAR (eventos publicos) ─────────────────────────

  @Get('calendar')
  async findAllCalendar(
    @Query('sport') sport?: string,
    @Query('type') type?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('search') search?: string,
  ) {
    return this.racesService.findAllCalendar({
      sport,
      type,
      dateFrom,
      dateTo,
      search,
    });
  }

  @Get('calendar/:id')
  async findOneCalendar(@Param('id', ParseUUIDPipe) id: string) {
    return this.racesService.findOneCalendar(id);
  }

  @Post('calendar')
  @UseGuards(JwtAuthGuard)
  async createCalendar(
    @Request() req: { user: { id: string } },
    @Body() dto: CreateRaceCalendarDto,
  ) {
    return this.racesService.createCalendar(dto, req.user.id);
  }

  @Patch('calendar/:id')
  @UseGuards(JwtAuthGuard)
  async updateCalendar(
    @Request() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<CreateRaceCalendarDto>,
  ) {
    return this.racesService.updateCalendar(id, dto, req.user.id);
  }

  @Delete('calendar/:id')
  @UseGuards(JwtAuthGuard)
  async deleteCalendar(
    @Request() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.racesService.deleteCalendar(id, req.user.id);
    return { message: 'Evento eliminado' };
  }

  // ─── HISTORY (datos privados del usuario) ────────────────

  @Get('history')
  @UseGuards(JwtAuthGuard)
  async findAllHistory(
    @Request() req: { user: { id: string } },
    @Query('sport') sport?: string,
    @Query('type') type?: string,
    @Query('dateFrom') dateFrom?: string,
    @Query('dateTo') dateTo?: string,
    @Query('search') search?: string,
  ) {
    return this.racesService.findAllHistoryByUser(req.user.id, {
      sport,
      type,
      dateFrom,
      dateTo,
      search,
    });
  }

  @Post('history')
  @UseGuards(JwtAuthGuard)
  async createHistory(
    @Request() req: { user: { id: string } },
    @Body() dto: CreateRaceHistoryDto,
  ) {
    return this.racesService.createHistory(dto, req.user.id);
  }

  @Post('history/import')
  @UseGuards(JwtAuthGuard)
  async importHistory(
    @Request() req: { user: { id: string } },
    @Body() records: CreateRaceHistoryDto[],
  ) {
    return this.racesService.importBatch(records, req.user.id);
  }

  @Patch('history/:id')
  @UseGuards(JwtAuthGuard)
  async updateHistory(
    @Request() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<CreateRaceHistoryDto>,
  ) {
    return this.racesService.updateHistory(id, dto, req.user.id);
  }

  @Delete('history/:id')
  @UseGuards(JwtAuthGuard)
  async deleteHistory(
    @Request() req: { user: { id: string } },
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.racesService.deleteHistory(id, req.user.id);
    return { message: 'Registro eliminado' };
  }
}
