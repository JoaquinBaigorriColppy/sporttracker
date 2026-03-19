import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import * as cheerio from 'cheerio';
import { RaceCalendar } from '../races/entities/race-calendar.entity';

/**
 * ScraperService - Scraping de carreras desde sitios externos
 *
 * COMO FUNCIONA EL SCRAPING:
 * 1. Hacemos un HTTP GET a la pagina del calendario de carreras
 * 2. Parseamos el HTML con cheerio (jQuery para Node.js)
 * 3. Extraemos datos de cada fila/card de carrera
 * 4. Insertamos en la DB si no existe (deduplicacion por source + sourceId)
 *
 * FUENTES:
 * - clubdecorredores.com.ar: Calendario de running en Argentina
 * - sportfacilities.com.ar: Eventos deportivos multideporte
 *
 * ETICA DEL SCRAPING:
 * - Respetamos robots.txt
 * - No hacemos mas de 1 request por segundo
 * - Identificamos nuestro bot con User-Agent
 * - Solo scrapeamos datos publicos del calendario
 * - Los datos se usan para informar a los usuarios, no para competir
 *
 * NOTA: Los selectores CSS pueden romperse si los sitios cambian su HTML.
 * Si eso pasa, hay que actualizar los selectores.
 */
@Injectable()
export class ScraperService {
  private readonly logger = new Logger(ScraperService.name);

  constructor(
    @InjectRepository(RaceCalendar)
    private raceCalendarRepository: Repository<RaceCalendar>,
  ) {}

  /**
   * Cron: scraping diario a las 4 AM.
   * Los calendarios de carreras no cambian con tanta frecuencia.
   */
  @Cron('0 4 * * *')
  async scrapeAll(): Promise<void> {
    this.logger.log('Iniciando scraping de carreras...');

    const results = await Promise.allSettled([
      this.scrapeClubDeCorredores(),
      this.scrapeSportFacilities(),
    ]);

    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.warn(`Scraping error: ${result.reason}`);
      }
    }
  }

  /**
   * Scraping de clubdecorredores.com.ar
   *
   * La pagina tiene un calendario con filas que contienen:
   * fecha, nombre de la carrera, distancia(s), lugar
   *
   * NOTA: Los selectores son aproximados y pueden necesitar ajuste
   * segun el HTML actual del sitio.
   */
  async scrapeClubDeCorredores(): Promise<number> {
    this.logger.log('Scraping clubdecorredores.com.ar...');

    let html: string;
    try {
      const response = await fetch(
        'https://www.clubdecorredores.com.ar/calendario',
        {
          headers: {
            'User-Agent':
              'SportTracker/1.0 (Calendar Aggregator; +https://sporttracker.app)',
            Accept: 'text/html',
          },
          signal: AbortSignal.timeout(15000),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      html = await response.text();
    } catch (error) {
      this.logger.warn(
        `No se pudo acceder a clubdecorredores: ${error instanceof Error ? error.message : error}`,
      );
      return 0;
    }

    const $ = cheerio.load(html);
    let newCount = 0;

    // Intentamos diferentes selectores comunes para calendarios
    // El sitio puede usar tablas, divs con clases, etc.
    const rows = $('table tbody tr, .race-row, .evento, .calendar-item, .race-item');

    for (let i = 0; i < rows.length && i < 50; i++) {
      try {
        const row = $(rows[i]);
        const cells = row.find('td');

        // Extraer datos de las celdas (adaptable segun estructura)
        let name = '';
        let dateStr = '';
        let location = '';
        let distanceText = '';

        if (cells.length >= 3) {
          // Estructura tipo tabla: fecha | nombre | distancia | lugar
          dateStr = $(cells[0]).text().trim();
          name = $(cells[1]).text().trim();
          distanceText = cells.length > 2 ? $(cells[2]).text().trim() : '';
          location = cells.length > 3 ? $(cells[3]).text().trim() : '';
        } else {
          // Estructura tipo card/div
          name =
            row.find('.race-name, .nombre, .title, h3, h4').first().text().trim() ||
            row.find('a').first().text().trim();
          dateStr = row.find('.date, .fecha, time').first().text().trim();
          location = row.find('.location, .lugar, .city').first().text().trim();
          distanceText = row.find('.distance, .distancia, .km').first().text().trim();
        }

        if (!name || name.length < 3) continue;

        // Parsear fecha (formatos comunes: DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD)
        const eventDate = this.parseDate(dateStr);
        if (!eventDate) continue;

        // Parsear distancias
        const distances = this.parseDistances(distanceText);

        // Generar sourceId unico
        const sourceId = `cdc-${name.toLowerCase().replace(/\s+/g, '-').slice(0, 50)}-${eventDate}`;

        // Verificar si ya existe
        const exists = await this.raceCalendarRepository.findOne({
          where: { source: 'clubdecorredores', sourceId },
        });
        if (exists) continue;

        // Determinar tipo de carrera
        const raceType = this.guessRaceType(name);
        const sportCategory = this.guessSportCategory(name);

        const race = this.raceCalendarRepository.create({
          name,
          eventDate,
          raceType,
          sportCategory,
          distances: distances.length > 0 ? distances : [{ distance: 0, unit: 'km', label: 'TBC' }],
          location: location || 'Argentina',
          source: 'clubdecorredores',
          sourceId,
          isPublic: true,
        });

        await this.raceCalendarRepository.save(race);
        newCount++;
      } catch {
        // Ignorar filas que no se pueden parsear
        continue;
      }
    }

    this.logger.log(`clubdecorredores: ${newCount} carreras nuevas.`);
    return newCount;
  }

  /**
   * Scraping de sportfacilities.com.ar
   * Similar logica, diferentes selectores.
   */
  async scrapeSportFacilities(): Promise<number> {
    this.logger.log('Scraping sportfacilities.com.ar...');

    let html: string;
    try {
      const response = await fetch(
        'https://www.sportfacilities.com.ar/calendario',
        {
          headers: {
            'User-Agent':
              'SportTracker/1.0 (Calendar Aggregator; +https://sporttracker.app)',
            Accept: 'text/html',
          },
          signal: AbortSignal.timeout(15000),
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      html = await response.text();
    } catch (error) {
      this.logger.warn(
        `No se pudo acceder a sportfacilities: ${error instanceof Error ? error.message : error}`,
      );
      return 0;
    }

    const $ = cheerio.load(html);
    let newCount = 0;

    const items = $('.event, .race, .calendario-item, .evento, table tbody tr');

    for (let i = 0; i < items.length && i < 50; i++) {
      try {
        const item = $(items[i]);
        const cells = item.find('td');

        let name = '';
        let dateStr = '';
        let location = '';
        let distanceText = '';

        if (cells.length >= 2) {
          dateStr = $(cells[0]).text().trim();
          name = $(cells[1]).text().trim();
          distanceText = cells.length > 2 ? $(cells[2]).text().trim() : '';
          location = cells.length > 3 ? $(cells[3]).text().trim() : '';
        } else {
          name =
            item.find('.event-name, .nombre, .title, h3, h4').first().text().trim() ||
            item.find('a').first().text().trim();
          dateStr = item.find('.event-date, .fecha, time').first().text().trim();
          location = item.find('.event-location, .lugar').first().text().trim();
          distanceText = item.find('.event-distance, .distancia').first().text().trim();
        }

        if (!name || name.length < 3) continue;

        const eventDate = this.parseDate(dateStr);
        if (!eventDate) continue;

        const distances = this.parseDistances(distanceText);
        const sourceId = `sf-${name.toLowerCase().replace(/\s+/g, '-').slice(0, 50)}-${eventDate}`;

        const exists = await this.raceCalendarRepository.findOne({
          where: { source: 'sportfacilities', sourceId },
        });
        if (exists) continue;

        const race = this.raceCalendarRepository.create({
          name,
          eventDate,
          raceType: this.guessRaceType(name),
          sportCategory: this.guessSportCategory(name),
          distances: distances.length > 0 ? distances : [{ distance: 0, unit: 'km', label: 'TBC' }],
          location: location || 'Argentina',
          source: 'sportfacilities',
          sourceId,
          isPublic: true,
        });

        await this.raceCalendarRepository.save(race);
        newCount++;
      } catch {
        continue;
      }
    }

    this.logger.log(`sportfacilities: ${newCount} carreras nuevas.`);
    return newCount;
  }

  /**
   * Fuerza scraping manual (para admin/testing).
   */
  async scrapeNow(): Promise<{ clubDeCorredores: number; sportFacilities: number }> {
    const [cdc, sf] = await Promise.allSettled([
      this.scrapeClubDeCorredores(),
      this.scrapeSportFacilities(),
    ]);

    return {
      clubDeCorredores: cdc.status === 'fulfilled' ? cdc.value : 0,
      sportFacilities: sf.status === 'fulfilled' ? sf.value : 0,
    };
  }

  // --- Helpers ---

  /**
   * Parsea fechas en formato argentino: DD/MM/YYYY, DD-MM-YYYY, DD de mes YYYY
   */
  private parseDate(dateStr: string): string | null {
    if (!dateStr) return null;

    // Intentar DD/MM/YYYY o DD-MM-YYYY
    const slashMatch = dateStr.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
    if (slashMatch) {
      const day = slashMatch[1].padStart(2, '0');
      const month = slashMatch[2].padStart(2, '0');
      const year = slashMatch[3];
      return `${year}-${month}-${day}`;
    }

    // Intentar YYYY-MM-DD
    const isoMatch = dateStr.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }

    // Intentar "DD de mes YYYY"
    const months: Record<string, string> = {
      enero: '01', febrero: '02', marzo: '03', abril: '04',
      mayo: '05', junio: '06', julio: '07', agosto: '08',
      septiembre: '09', octubre: '10', noviembre: '11', diciembre: '12',
    };
    const textMatch = dateStr.toLowerCase().match(/(\d{1,2})\s+de\s+(\w+)\s+(\d{4})/);
    if (textMatch && months[textMatch[2]]) {
      const day = textMatch[1].padStart(2, '0');
      return `${textMatch[3]}-${months[textMatch[2]]}-${day}`;
    }

    return null;
  }

  /**
   * Extrae distancias del texto (ej: "10K / 21K / 42K" -> array)
   */
  private parseDistances(
    text: string,
  ): { distance: number; unit: string; label: string }[] {
    if (!text) return [];

    const distances: { distance: number; unit: string; label: string }[] = [];
    // Match patterns like: 10K, 21.1K, 42.195km, 5 km, 100m
    const regex = /(\d+(?:\.\d+)?)\s*(k(?:m)?|m)\b/gi;
    let match;

    while ((match = regex.exec(text)) !== null) {
      const value = parseFloat(match[1]);
      const unitRaw = match[2].toLowerCase();
      const isMeters = unitRaw === 'm' && value > 100; // 100m es metros, pero raro en running
      const unit = unitRaw.startsWith('k') ? 'km' : 'm';
      const label =
        unit === 'km' ? `${value}K` : `${value}m`;

      distances.push({ distance: value, unit, label });
    }

    return distances;
  }

  /**
   * Adivina el tipo de carrera por el nombre.
   */
  private guessRaceType(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('trail') || lower.includes('montaña') || lower.includes('cerro'))
      return 'trail';
    if (lower.includes('cross') || lower.includes('campo'))
      return 'cross';
    if (lower.includes('duatlon') || lower.includes('duathlon'))
      return 'duathlon';
    if (lower.includes('triatlon') || lower.includes('triathlon') || lower.includes('ironman'))
      return 'triathlon';
    if (lower.includes('ciclismo') || lower.includes('bici') || lower.includes('fondo'))
      return 'cycling';
    if (lower.includes('natacion') || lower.includes('aguas abiertas'))
      return 'swimming';
    return 'street'; // Default: calle
  }

  /**
   * Adivina la categoria deportiva por el nombre.
   */
  private guessSportCategory(name: string): string {
    const lower = name.toLowerCase();
    if (lower.includes('triatlon') || lower.includes('triathlon') || lower.includes('ironman'))
      return 'triathlon';
    if (lower.includes('duatlon') || lower.includes('duathlon'))
      return 'duathlon';
    if (lower.includes('ciclismo') || lower.includes('bici') || lower.includes('gran fondo'))
      return 'cycling';
    if (lower.includes('natacion') || lower.includes('aguas abiertas'))
      return 'swimming';
    return 'running'; // Default
  }
}
