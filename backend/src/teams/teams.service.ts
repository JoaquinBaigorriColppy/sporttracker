import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Team } from './entities/team.entity';
import { TeamMember } from './entities/team-member.entity';
import { TeamRaceSignup } from './entities/team-race-signup.entity';
import { CreateTeamDto } from './dto/create-team.dto';
import { SignupRaceDto } from './dto/signup-race.dto';
import { UpdateResultDto } from './dto/update-result.dto';

@Injectable()
export class TeamsService {
  constructor(
    @InjectRepository(Team)
    private teamsRepository: Repository<Team>,

    @InjectRepository(TeamMember)
    private membersRepository: Repository<TeamMember>,

    @InjectRepository(TeamRaceSignup)
    private signupsRepository: Repository<TeamRaceSignup>,
  ) {}

  /**
   * Crea un equipo nuevo y agrega al creador como admin.
   * Genera un invite code unico de 8 caracteres.
   */
  async create(userId: string, dto: CreateTeamDto): Promise<Team> {
    const inviteCode = await this.generateInviteCode();

    const team = this.teamsRepository.create({
      ...dto,
      createdBy: { id: userId },
      inviteCode,
    });

    const savedTeam = await this.teamsRepository.save(team);

    // Agregar al creador como admin del equipo
    const member = this.membersRepository.create({
      team: { id: savedTeam.id },
      user: { id: userId },
      role: 'admin',
    });
    await this.membersRepository.save(member);

    return this.findOne(savedTeam.id);
  }

  /**
   * Retorna todos los equipos donde el usuario es miembro.
   * Incluye member count y el role del usuario actual.
   */
  async findUserTeams(userId: string) {
    const memberships = await this.membersRepository.find({
      where: { user: { id: userId } },
      relations: ['team'],
    });

    const results = [];
    for (const membership of memberships) {
      const memberCount = await this.membersRepository.count({
        where: { team: { id: membership.team.id } },
      });

      results.push({
        ...membership.team,
        memberCount,
        myRole: membership.role,
      });
    }

    return results;
  }

  /**
   * Retorna un equipo con sus miembros (con datos del user)
   * y las inscripciones a carreras agrupadas.
   */
  async findOne(teamId: string) {
    const team = await this.teamsRepository.findOne({
      where: { id: teamId },
    });

    if (!team) {
      throw new NotFoundException('Equipo no encontrado');
    }

    // Obtener miembros con datos del usuario
    const members = await this.membersRepository.find({
      where: { team: { id: teamId } },
      relations: ['user'],
      order: { joinedAt: 'ASC' },
    });

    // Obtener inscripciones a carreras con datos de carrera y usuario
    const signups = await this.signupsRepository.find({
      where: { team: { id: teamId } },
      relations: ['raceCalendar', 'user'],
      order: { createdAt: 'ASC' },
    });

    // Agrupar signups por carrera
    const racesMap = new Map<string, {
      race: { id: string; name: string; eventDate: string; location: string; distances: unknown[] };
      signups: { userId: string; userName: string; selectedDistance: number | null; status: string; resultTimeSeconds: number | null; resultPosition: number | null }[];
    }>();

    for (const signup of signups) {
      if (!signup.raceCalendar) continue;
      const raceId = signup.raceCalendar.id;

      if (!racesMap.has(raceId)) {
        racesMap.set(raceId, {
          race: {
            id: signup.raceCalendar.id,
            name: signup.raceCalendar.name,
            eventDate: signup.raceCalendar.eventDate,
            location: signup.raceCalendar.location,
            distances: signup.raceCalendar.distances || [],
          },
          signups: [],
        });
      }

      racesMap.get(raceId)!.signups.push({
        userId: signup.user?.id || '',
        userName: signup.user ? `${signup.user.firstName} ${signup.user.lastName}` : 'Unknown',
        selectedDistance: signup.selectedDistance,
        status: signup.status,
        resultTimeSeconds: signup.resultTimeSeconds,
        resultPosition: signup.resultPosition,
      });
    }

    return {
      ...team,
      members: members.map((m) => ({
        id: m.user?.id || m.id,
        name: m.user ? `${m.user.firstName} ${m.user.lastName}` : 'Unknown',
        email: m.user?.email,
        role: m.role,
        joinedAt: m.joinedAt,
      })),
      races: Array.from(racesMap.values()),
    };
  }

  /**
   * Un usuario se une a un equipo usando el invite code.
   * Si ya es miembro, lanza ConflictException.
   */
  async joinByCode(userId: string, inviteCode: string): Promise<TeamMember> {
    const team = await this.teamsRepository.findOne({
      where: { inviteCode },
    });

    if (!team) {
      throw new NotFoundException('Codigo de invitacion invalido');
    }

    // Verificar si ya es miembro
    const existing = await this.membersRepository.findOne({
      where: { team: { id: team.id }, user: { id: userId } },
    });

    if (existing) {
      throw new ConflictException('Ya eres miembro de este equipo');
    }

    const member = this.membersRepository.create({
      team: { id: team.id },
      user: { id: userId },
      role: 'member',
    });

    return this.membersRepository.save(member);
  }

  /**
   * Un usuario deja un equipo.
   * Los admins tambien pueden salir (el equipo queda sin admin).
   */
  async leave(userId: string, teamId: string): Promise<void> {
    const member = await this.membersRepository.findOne({
      where: { team: { id: teamId }, user: { id: userId } },
    });

    if (!member) {
      throw new NotFoundException('No eres miembro de este equipo');
    }

    await this.membersRepository.remove(member);
  }

  /**
   * Elimina un equipo. Solo el admin puede hacerlo.
   * Gracias al CASCADE, se eliminan miembros e inscripciones automaticamente.
   */
  async delete(userId: string, teamId: string): Promise<void> {
    const member = await this.membersRepository.findOne({
      where: { team: { id: teamId }, user: { id: userId } },
    });

    if (!member || member.role !== 'admin') {
      throw new ForbiddenException('Solo el admin puede eliminar el equipo');
    }

    await this.teamsRepository.delete(teamId);
  }

  /**
   * Inscribe a un usuario en una carrera dentro del contexto de un equipo.
   * El usuario debe ser miembro del equipo.
   */
  async signupForRace(
    userId: string,
    teamId: string,
    raceId: string,
    dto: SignupRaceDto,
  ): Promise<TeamRaceSignup> {
    // Verificar que el usuario es miembro del equipo
    const member = await this.membersRepository.findOne({
      where: { team: { id: teamId }, user: { id: userId } },
    });

    if (!member) {
      throw new ForbiddenException('No eres miembro de este equipo');
    }

    // Verificar si ya esta inscrito
    const existing = await this.signupsRepository.findOne({
      where: {
        team: { id: teamId },
        raceCalendar: { id: raceId },
        user: { id: userId },
      },
    });

    if (existing) {
      throw new ConflictException('Ya estas inscrito en esta carrera para este equipo');
    }

    const signup = this.signupsRepository.create({
      team: { id: teamId },
      raceCalendar: { id: raceId },
      user: { id: userId },
      selectedDistance: dto.selectedDistance,
      notes: dto.notes,
    });

    return this.signupsRepository.save(signup);
  }

  /**
   * Actualiza el resultado de un usuario en una carrera (tiempo, posicion, estado).
   * Solo el propio usuario puede actualizar su resultado.
   */
  async updateResult(
    userId: string,
    teamId: string,
    raceId: string,
    dto: UpdateResultDto,
  ): Promise<TeamRaceSignup> {
    const signup = await this.signupsRepository.findOne({
      where: {
        team: { id: teamId },
        raceCalendar: { id: raceId },
        user: { id: userId },
      },
    });

    if (!signup) {
      throw new NotFoundException('No se encontro la inscripcion a esta carrera');
    }

    Object.assign(signup, dto);
    return this.signupsRepository.save(signup);
  }

  /**
   * Retorna todas las inscripciones a carreras de un equipo.
   */
  async findTeamRaces(teamId: string): Promise<TeamRaceSignup[]> {
    return this.signupsRepository.find({
      where: { team: { id: teamId } },
      relations: ['raceCalendar', 'user'],
      order: { createdAt: 'DESC' },
    });
  }

  /**
   * Genera un codigo de invitacion unico de 8 caracteres alfanumericos.
   * Verifica que no exista ya en la base de datos.
   */
  async generateInviteCode(): Promise<string> {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghkmnpqrstuvwxyz23456789';
    let code = '';
    let exists = true;

    while (exists) {
      code = '';
      for (let i = 0; i < 8; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const existing = await this.teamsRepository.findOne({
        where: { inviteCode: code },
      });
      exists = !!existing;
    }

    return code;
  }
}
