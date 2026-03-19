import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RaceCalendar } from './entities/race-calendar.entity';
import { RaceHistory } from './entities/race-history.entity';
import { CreateRaceCalendarDto } from './dto/create-race-calendar.dto';
import { CreateRaceHistoryDto } from './dto/create-race-history.dto';

/**
 * RacesService - Logica de negocio para calendario de carreras e historial
 *
 * Calendario: eventos publicos que cualquier usuario puede ver.
 * Historial: registros privados de cada usuario con sus tiempos y posiciones.
 *
 * El paceSeconds se calcula automaticamente al crear/actualizar un registro
 * de historial: paceSeconds = timeSeconds / distance (ritmo por unidad de distancia).
 */
@Injectable()
export class RacesService {
  constructor(
    @InjectRepository(RaceCalendar)
    private calendarRepository: Repository<RaceCalendar>,

    @InjectRepository(RaceHistory)
    private historyRepository: Repository<RaceHistory>,
  ) {}

  // ─── CALENDAR ────────────────────────────────────────────

  /**
   * Lista eventos del calendario con filtros opcionales.
   * Soporta busqueda por texto en nombre y ubicacion.
   */
  async findAllCalendar(filters: {
    sport?: string;
    type?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
  }): Promise<RaceCalendar[]> {
    const qb = this.calendarRepository
      .createQueryBuilder('race')
      .leftJoinAndSelect('race.createdBy', 'user')
      .where('race.isPublic = :isPublic', { isPublic: true });

    if (filters.sport) {
      qb.andWhere('race.sportCategory = :sport', { sport: filters.sport });
    }

    if (filters.type) {
      qb.andWhere('race.raceType = :type', { type: filters.type });
    }

    if (filters.dateFrom) {
      qb.andWhere('race.eventDate >= :dateFrom', { dateFrom: filters.dateFrom });
    }

    if (filters.dateTo) {
      qb.andWhere('race.eventDate <= :dateTo', { dateTo: filters.dateTo });
    }

    if (filters.search) {
      qb.andWhere(
        '(LOWER(race.name) LIKE :search OR LOWER(race.location) LIKE :search)',
        { search: `%${filters.search.toLowerCase()}%` },
      );
    }

    qb.orderBy('race.eventDate', 'ASC');

    return qb.getMany();
  }

  async findOneCalendar(id: string): Promise<RaceCalendar> {
    const race = await this.calendarRepository.findOne({
      where: { id },
      relations: ['createdBy'],
    });

    if (!race) {
      throw new NotFoundException('Evento no encontrado');
    }

    return race;
  }

  async createCalendar(
    dto: CreateRaceCalendarDto,
    userId: string,
  ): Promise<RaceCalendar> {
    const race = this.calendarRepository.create({
      ...dto,
      createdBy: { id: userId },
    });

    return this.calendarRepository.save(race);
  }

  async updateCalendar(
    id: string,
    dto: Partial<CreateRaceCalendarDto>,
    userId: string,
  ): Promise<RaceCalendar> {
    const race = await this.findOneCalendar(id);

    // Solo el creador puede editar el evento
    if (race.createdBy && race.createdBy.id !== userId) {
      throw new ForbiddenException('No tenes permiso para editar este evento');
    }

    Object.assign(race, dto);
    return this.calendarRepository.save(race);
  }

  async deleteCalendar(id: string, userId: string): Promise<void> {
    const race = await this.findOneCalendar(id);

    if (race.createdBy && race.createdBy.id !== userId) {
      throw new ForbiddenException('No tenes permiso para eliminar este evento');
    }

    await this.calendarRepository.remove(race);
  }

  // ─── HISTORY ─────────────────────────────────────────────

  /**
   * Lista el historial de carreras de un usuario con filtros opcionales.
   */
  async findAllHistoryByUser(
    userId: string,
    filters: {
      sport?: string;
      type?: string;
      dateFrom?: string;
      dateTo?: string;
      search?: string;
    },
  ): Promise<RaceHistory[]> {
    const qb = this.historyRepository
      .createQueryBuilder('history')
      .leftJoinAndSelect('history.raceCalendar', 'calendar')
      .where('history.userId = :userId', { userId });

    if (filters.sport) {
      qb.andWhere('history.sport = :sport', { sport: filters.sport });
    }

    if (filters.type) {
      qb.andWhere('history.raceType = :type', { type: filters.type });
    }

    if (filters.dateFrom) {
      qb.andWhere('history.raceDate >= :dateFrom', { dateFrom: filters.dateFrom });
    }

    if (filters.dateTo) {
      qb.andWhere('history.raceDate <= :dateTo', { dateTo: filters.dateTo });
    }

    if (filters.search) {
      qb.andWhere('LOWER(history.raceName) LIKE :search', {
        search: `%${filters.search.toLowerCase()}%`,
      });
    }

    qb.orderBy('history.raceDate', 'DESC');

    return qb.getMany();
  }

  async createHistory(
    dto: CreateRaceHistoryDto,
    userId: string,
  ): Promise<RaceHistory> {
    const paceSeconds = this.calculatePace(dto.timeSeconds, dto.distance);

    const history = this.historyRepository.create({
      ...dto,
      userId,
      paceSeconds,
    });

    return this.historyRepository.save(history);
  }

  async updateHistory(
    id: string,
    dto: Partial<CreateRaceHistoryDto>,
    userId: string,
  ): Promise<RaceHistory> {
    const history = await this.historyRepository.findOne({
      where: { id, userId },
    });

    if (!history) {
      throw new NotFoundException('Registro no encontrado');
    }

    Object.assign(history, dto);

    // Recalcular pace si cambio el tiempo o la distancia
    const distance = dto.distance ?? history.distance;
    const timeSeconds = dto.timeSeconds ?? history.timeSeconds;
    history.paceSeconds = this.calculatePace(timeSeconds, distance);

    return this.historyRepository.save(history);
  }

  async deleteHistory(id: string, userId: string): Promise<void> {
    const history = await this.historyRepository.findOne({
      where: { id, userId },
    });

    if (!history) {
      throw new NotFoundException('Registro no encontrado');
    }

    await this.historyRepository.remove(history);
  }

  /**
   * Importa multiples registros de historial en una sola operacion.
   * Usado para importaciones desde Excel o Google Sheets.
   */
  async importBatch(
    records: CreateRaceHistoryDto[],
    userId: string,
  ): Promise<RaceHistory[]> {
    const entities = records.map((dto) => {
      const paceSeconds = this.calculatePace(dto.timeSeconds, dto.distance);
      return this.historyRepository.create({
        ...dto,
        userId,
        paceSeconds,
      });
    });

    return this.historyRepository.save(entities);
  }

  // ─── HELPERS ─────────────────────────────────────────────

  /**
   * Calcula el ritmo (pace) en segundos por unidad de distancia.
   * Ejemplo: 3600 segundos / 10 km = 360 seg/km (6:00 min/km)
   */
  private calculatePace(timeSeconds: number, distance: number): number {
    if (!distance || distance <= 0) return 0;
    return Math.round(timeSeconds / distance);
  }
}
