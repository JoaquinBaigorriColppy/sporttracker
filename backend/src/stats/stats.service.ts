import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RaceHistory } from '../races/entities/race-history.entity';

export interface SummaryResult {
  totalRaces: number;
  totalDistance: number;
  racesByYear: { year: number; count: number }[];
  racesBySport: { sport: string; count: number }[];
  kmThisMonth: number;
}

export interface PersonalRecord {
  sport: string;
  distance: number;
  distanceUnit: string;
  bestTimeSeconds: number;
  bestPaceSeconds: number;
  raceDate: Date;
  raceName: string;
}

export interface ProgressionEntry {
  raceDate: Date;
  raceName: string;
  timeSeconds: number;
  paceSeconds: number;
}

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(RaceHistory)
    private raceHistoryRepo: Repository<RaceHistory>,
  ) {}

  /**
   * Resumen general de estadisticas del usuario.
   * Usa agregaciones SQL para calcular todo en una sola pasada donde es posible.
   */
  async getSummary(userId: string): Promise<SummaryResult> {
    const qb = this.raceHistoryRepo.createQueryBuilder('rh');

    // Total de carreras y distancia total
    const totals = await qb
      .select('COUNT(*)::int', 'totalRaces')
      .addSelect('COALESCE(SUM(rh.distance), 0)', 'totalDistance')
      .where('rh.userId = :userId', { userId })
      .getRawOne();

    // Carreras por ano
    const racesByYear = await this.raceHistoryRepo
      .createQueryBuilder('rh')
      .select('EXTRACT(YEAR FROM rh.raceDate)::int', 'year')
      .addSelect('COUNT(*)::int', 'count')
      .where('rh.userId = :userId', { userId })
      .groupBy('year')
      .orderBy('year', 'DESC')
      .getRawMany();

    // Carreras por deporte
    const racesBySport = await this.raceHistoryRepo
      .createQueryBuilder('rh')
      .select('rh.sport', 'sport')
      .addSelect('COUNT(*)::int', 'count')
      .where('rh.userId = :userId', { userId })
      .groupBy('rh.sport')
      .orderBy('count', 'DESC')
      .getRawMany();

    // Km este mes (solo distancias en km; las de mi se excluyen para simplificar)
    const now = new Date();
    const firstOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const kmThisMonthResult = await this.raceHistoryRepo
      .createQueryBuilder('rh')
      .select('COALESCE(SUM(rh.distance), 0)', 'km')
      .where('rh.userId = :userId', { userId })
      .andWhere('rh.distanceUnit = :unit', { unit: 'km' })
      .andWhere('rh.raceDate >= :firstOfMonth', { firstOfMonth })
      .getRawOne();

    return {
      totalRaces: totals.totalRaces ?? 0,
      totalDistance: parseFloat(totals.totalDistance) || 0,
      racesByYear,
      racesBySport,
      kmThisMonth: parseFloat(kmThisMonthResult.km) || 0,
    };
  }

  /**
   * Records personales: mejor tiempo por cada distancia unica.
   *
   * Equivalente SQL:
   *   SELECT DISTINCT ON (distance, sport) *
   *   FROM race_history
   *   WHERE user_id = $1
   *   ORDER BY distance, sport, time_seconds ASC
   *
   * TypeORM no soporta DISTINCT ON directamente, asi que usamos un subquery
   * para encontrar el minimo timeSeconds por (distance, sport, distanceUnit).
   */
  async getPersonalRecords(
    userId: string,
    sport?: string,
  ): Promise<PersonalRecord[]> {
    // Subquery: minimo timeSeconds por combinacion (distance, sport, distanceUnit)
    const subQuery = this.raceHistoryRepo
      .createQueryBuilder('sub')
      .select('sub.sport', 'sport')
      .addSelect('sub.distance', 'distance')
      .addSelect('sub.distanceUnit', 'distanceUnit')
      .addSelect('MIN(sub.timeSeconds)', 'minTime')
      .where('sub.userId = :userId')
      .groupBy('sub.sport')
      .addGroupBy('sub.distance')
      .addGroupBy('sub.distanceUnit');

    if (sport) {
      subQuery.andWhere('sub.sport = :sport');
    }

    // Query principal: unir con la subquery para obtener los datos completos
    const qb = this.raceHistoryRepo
      .createQueryBuilder('rh')
      .innerJoin(
        '(' + subQuery.getQuery() + ')',
        'best',
        'rh.sport = best.sport AND rh.distance = best.distance AND rh.distanceUnit = best."distanceUnit" AND rh.timeSeconds = best."minTime"',
      )
      .setParameters({ userId, ...(sport ? { sport } : {}) })
      .where('rh.userId = :userId', { userId })
      .select([
        'rh.sport AS sport',
        'rh.distance AS distance',
        'rh.distanceUnit AS "distanceUnit"',
        'rh.timeSeconds AS "bestTimeSeconds"',
        'rh.paceSeconds AS "bestPaceSeconds"',
        'rh.raceDate AS "raceDate"',
        'rh.raceName AS "raceName"',
      ])
      .orderBy('rh.distance', 'ASC')
      .addOrderBy('rh.sport', 'ASC');

    if (sport) {
      qb.andWhere('rh.sport = :sport', { sport });
    }

    return qb.getRawMany();
  }

  /**
   * Progresion: todas las carreras a una distancia dada, ordenadas por fecha.
   * Permite ver la mejora del tiempo a lo largo del tiempo.
   */
  async getProgression(
    userId: string,
    distance: number,
    sport?: string,
  ): Promise<ProgressionEntry[]> {
    const qb = this.raceHistoryRepo
      .createQueryBuilder('rh')
      .select([
        'rh.raceDate AS "raceDate"',
        'rh.raceName AS "raceName"',
        'rh.timeSeconds AS "timeSeconds"',
        'rh.paceSeconds AS "paceSeconds"',
      ])
      .where('rh.userId = :userId', { userId })
      .andWhere('rh.distance = :distance', { distance })
      .orderBy('rh.raceDate', 'ASC');

    if (sport) {
      qb.andWhere('rh.sport = :sport', { sport });
    }

    return qb.getRawMany();
  }
}
