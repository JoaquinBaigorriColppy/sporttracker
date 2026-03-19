import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Body,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { TeamsService } from './teams.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CreateTeamDto } from './dto/create-team.dto';
import { JoinTeamDto } from './dto/join-team.dto';
import { SignupRaceDto } from './dto/signup-race.dto';
import { UpdateResultDto } from './dto/update-result.dto';

@Controller('teams')
@UseGuards(JwtAuthGuard)
export class TeamsController {
  constructor(private teamsService: TeamsService) {}

  /**
   * GET /teams - Retorna todos los equipos del usuario autenticado.
   */
  @Get()
  async findUserTeams(@Request() req: { user: { id: string } }) {
    return this.teamsService.findUserTeams(req.user.id);
  }

  /**
   * POST /teams - Crea un nuevo equipo.
   * El usuario autenticado queda como admin.
   */
  @Post()
  async create(
    @Request() req: { user: { id: string } },
    @Body() dto: CreateTeamDto,
  ) {
    return this.teamsService.create(req.user.id, dto);
  }

  /**
   * GET /teams/:id - Retorna un equipo con sus miembros y carreras.
   */
  @Get(':id')
  async findOne(@Param('id') id: string) {
    return this.teamsService.findOne(id);
  }

  /**
   * DELETE /teams/:id - Elimina un equipo (solo admin).
   */
  @Delete(':id')
  async delete(
    @Request() req: { user: { id: string } },
    @Param('id') id: string,
  ) {
    await this.teamsService.delete(req.user.id, id);
    return { message: 'Equipo eliminado' };
  }

  /**
   * POST /teams/join - Unirse a un equipo con invite code.
   */
  @Post('join')
  async join(
    @Request() req: { user: { id: string } },
    @Body() dto: JoinTeamDto,
  ) {
    return this.teamsService.joinByCode(req.user.id, dto.inviteCode);
  }

  /**
   * DELETE /teams/:id/leave - Salir de un equipo.
   */
  @Delete(':id/leave')
  async leave(
    @Request() req: { user: { id: string } },
    @Param('id') id: string,
  ) {
    await this.teamsService.leave(req.user.id, id);
    return { message: 'Has salido del equipo' };
  }

  /**
   * GET /teams/:id/races - Retorna las inscripciones a carreras del equipo.
   */
  @Get(':id/races')
  async findTeamRaces(@Param('id') id: string) {
    return this.teamsService.findTeamRaces(id);
  }

  /**
   * POST /teams/:id/races/:raceId/signup - Inscribirse a una carrera dentro del equipo.
   */
  @Post(':id/races/:raceId/signup')
  async signupForRace(
    @Request() req: { user: { id: string } },
    @Param('id') id: string,
    @Param('raceId') raceId: string,
    @Body() dto: SignupRaceDto,
  ) {
    return this.teamsService.signupForRace(req.user.id, id, raceId, dto);
  }

  /**
   * PATCH /teams/:id/races/:raceId/result - Actualizar resultado post-carrera.
   */
  @Patch(':id/races/:raceId/result')
  async updateResult(
    @Request() req: { user: { id: string } },
    @Param('id') id: string,
    @Param('raceId') raceId: string,
    @Body() dto: UpdateResultDto,
  ) {
    return this.teamsService.updateResult(req.user.id, id, raceId, dto);
  }
}
