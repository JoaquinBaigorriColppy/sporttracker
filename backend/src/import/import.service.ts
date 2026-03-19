import { Injectable, BadRequestException } from '@nestjs/common';
import * as XLSX from 'xlsx';

/**
 * ImportService - Parsea archivos Excel (.xlsx/.xls) de carreras
 *
 * COMO FUNCIONA:
 * 1. El frontend sube el archivo via multipart/form-data
 * 2. El controller recibe el buffer del archivo (via Multer)
 * 3. Este service lo parsea con la libreria xlsx (SheetJS)
 * 4. Extrae las filas y las mapea al formato CreateHistoryRace
 * 5. Retorna un array de carreras listas para insertar
 *
 * SEGURIDAD:
 * - Validamos que el archivo sea un Excel valido (xlsx/xls)
 * - Limitamos el tamaño a 5MB
 * - Limitamos a 500 filas max para prevenir abuso
 * - Sanitizamos todos los strings (trim, longitud maxima)
 * - No ejecutamos macros ni formulas (xlsx lee solo datos)
 *
 * FORMATO ESPERADO DEL EXCEL:
 * La primera fila debe ser el header con estos nombres de columna
 * (case-insensitive, acepta variaciones):
 *
 * | Nombre | Fecha | Deporte | Tipo | Distancia | Unidad | Horas | Minutos | Segundos | Pos General | Pos Categoria | Participantes | Notas |
 *
 * Columnas obligatorias: Nombre, Fecha, Distancia
 * Columnas opcionales: todas las demas
 */

export interface ParsedRace {
  raceName: string;
  raceDate: string;
  sport: string;
  raceType: string;
  distance: number;
  distanceUnit: string;
  timeSeconds: number;
  positionGeneral?: number;
  positionCategory?: number;
  totalParticipants?: number;
  notes?: string;
}

// Mapeo de nombres de columna aceptados -> campo interno
const COLUMN_MAP: Record<string, string> = {
  // Nombre de carrera
  nombre: 'raceName',
  carrera: 'raceName',
  'nombre de carrera': 'raceName',
  race: 'raceName',
  name: 'raceName',

  // Fecha
  fecha: 'raceDate',
  date: 'raceDate',

  // Deporte
  deporte: 'sport',
  sport: 'sport',

  // Tipo
  tipo: 'raceType',
  type: 'raceType',
  'tipo de carrera': 'raceType',

  // Distancia
  distancia: 'distance',
  distance: 'distance',
  km: 'distance',

  // Unidad
  unidad: 'distanceUnit',
  unit: 'distanceUnit',

  // Tiempo
  horas: 'hours',
  hours: 'hours',
  hs: 'hours',
  minutos: 'minutes',
  minutes: 'minutes',
  min: 'minutes',
  segundos: 'seconds',
  seconds: 'seconds',
  seg: 'seconds',
  tiempo: 'time',
  time: 'time',

  // Posiciones
  'pos general': 'positionGeneral',
  'posicion general': 'positionGeneral',
  'pos. general': 'positionGeneral',
  posicion: 'positionGeneral',
  position: 'positionGeneral',

  'pos categoria': 'positionCategory',
  'posicion categoria': 'positionCategory',
  'pos. categoria': 'positionCategory',

  participantes: 'totalParticipants',
  'total participantes': 'totalParticipants',
  participants: 'totalParticipants',

  // Notas
  notas: 'notes',
  notes: 'notes',
  comentarios: 'notes',
};

// Mapeo de deportes en español a valores del backend
const SPORT_MAP: Record<string, string> = {
  running: 'running',
  correr: 'running',
  atletismo: 'running',
  ciclismo: 'cycling',
  cycling: 'cycling',
  bici: 'cycling',
  natacion: 'swimming',
  swimming: 'swimming',
  duatlon: 'duathlon',
  duathlon: 'duathlon',
  triatlon: 'triathlon',
  triathlon: 'triathlon',
};

const RACE_TYPE_MAP: Record<string, string> = {
  calle: 'street',
  street: 'street',
  asfalto: 'street',
  ruta: 'street',
  trail: 'trail',
  montaña: 'trail',
  'montania': 'trail',
  cross: 'cross',
  pista: 'track',
  track: 'track',
};

@Injectable()
export class ImportService {
  /**
   * Parsea un buffer de archivo Excel y retorna las carreras.
   */
  parseExcel(buffer: Buffer, originalName: string): ParsedRace[] {
    // Validar extension
    const ext = originalName.split('.').pop()?.toLowerCase();
    if (!ext || !['xlsx', 'xls'].includes(ext)) {
      throw new BadRequestException(
        'Formato no soportado. Solo se aceptan archivos .xlsx o .xls',
      );
    }

    // Parsear con xlsx
    let workbook: XLSX.WorkBook;
    try {
      workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });
    } catch {
      throw new BadRequestException(
        'No se pudo leer el archivo. Asegurate de que sea un Excel valido.',
      );
    }

    // Usar la primera hoja
    const sheetName = workbook.SheetNames[0];
    if (!sheetName) {
      throw new BadRequestException('El archivo no tiene hojas de calculo.');
    }

    const sheet = workbook.Sheets[sheetName];
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, {
      defval: '',
    });

    if (rows.length === 0) {
      throw new BadRequestException('El archivo esta vacio.');
    }

    if (rows.length > 500) {
      throw new BadRequestException(
        'El archivo tiene mas de 500 filas. Dividilo en archivos mas chicos.',
      );
    }

    // Mapear headers
    const firstRow = rows[0];
    const headerMap = this.mapHeaders(Object.keys(firstRow));

    // Parsear cada fila
    const results: ParsedRace[] = [];
    const errors: string[] = [];

    for (let i = 0; i < rows.length; i++) {
      try {
        const race = this.parseRow(rows[i], headerMap, i + 2); // +2: fila 1 es header, fila 2 es primera data
        if (race) results.push(race);
      } catch (error) {
        errors.push(
          `Fila ${i + 2}: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        );
      }
    }

    if (results.length === 0 && errors.length > 0) {
      throw new BadRequestException(
        `No se pudo importar ninguna carrera. Errores: ${errors.slice(0, 5).join('; ')}`,
      );
    }

    return results;
  }

  /**
   * Mapea los headers del Excel a los campos internos.
   * Es flexible: acepta "Nombre", "nombre", "NOMBRE", "Carrera", etc.
   */
  private mapHeaders(
    headers: string[],
  ): Map<string, string> {
    const map = new Map<string, string>();

    for (const header of headers) {
      const normalized = header.toLowerCase().trim();
      const mapped = COLUMN_MAP[normalized];
      if (mapped) {
        map.set(header, mapped);
      }
    }

    // Verificar que al menos tenemos los campos obligatorios
    const values = new Set(map.values());
    if (!values.has('raceName')) {
      throw new BadRequestException(
        'No se encontro la columna "Nombre" o "Carrera" en el archivo.',
      );
    }
    if (!values.has('distance')) {
      throw new BadRequestException(
        'No se encontro la columna "Distancia" o "Km" en el archivo.',
      );
    }

    return map;
  }

  /**
   * Parsea una fila del Excel en una ParsedRace.
   */
  private parseRow(
    row: Record<string, unknown>,
    headerMap: Map<string, string>,
    rowNumber: number,
  ): ParsedRace | null {
    // Construir objeto con campos mapeados
    const mapped: Record<string, unknown> = {};
    for (const [excelHeader, field] of headerMap) {
      mapped[field] = row[excelHeader];
    }

    // Nombre (obligatorio)
    const raceName = String(mapped.raceName || '').trim();
    if (!raceName) return null; // Fila vacia, skip

    // Distancia (obligatorio)
    const distance = parseFloat(String(mapped.distance || '0'));
    if (!distance || distance <= 0) {
      throw new Error(`Distancia invalida: "${mapped.distance}"`);
    }

    // Fecha
    let raceDate = '';
    if (mapped.raceDate) {
      raceDate = this.parseDate(mapped.raceDate);
      if (!raceDate) {
        throw new Error(`Fecha invalida: "${mapped.raceDate}"`);
      }
    } else {
      raceDate = new Date().toISOString().split('T')[0]; // Default: hoy
    }

    // Tiempo
    let timeSeconds = 0;
    if (mapped.time) {
      // Campo "tiempo" directo (formato H:MM:SS o MM:SS)
      timeSeconds = this.parseTimeString(String(mapped.time));
    } else {
      const hours = parseInt(String(mapped.hours || '0'), 10) || 0;
      const minutes = parseInt(String(mapped.minutes || '0'), 10) || 0;
      const seconds = parseInt(String(mapped.seconds || '0'), 10) || 0;
      timeSeconds = hours * 3600 + minutes * 60 + seconds;
    }

    // Deporte
    const sportRaw = String(mapped.sport || 'running').toLowerCase().trim();
    const sport = SPORT_MAP[sportRaw] || 'running';

    // Tipo
    const typeRaw = String(mapped.raceType || 'calle').toLowerCase().trim();
    const raceType = RACE_TYPE_MAP[typeRaw] || 'street';

    // Unidad
    const distanceUnit = String(mapped.distanceUnit || 'km').toLowerCase().trim();

    return {
      raceName: raceName.substring(0, 255),
      raceDate,
      sport,
      raceType,
      distance,
      distanceUnit: distanceUnit === 'mi' ? 'mi' : 'km',
      timeSeconds,
      positionGeneral: this.parseOptionalInt(mapped.positionGeneral),
      positionCategory: this.parseOptionalInt(mapped.positionCategory),
      totalParticipants: this.parseOptionalInt(mapped.totalParticipants),
      notes: mapped.notes ? String(mapped.notes).trim().substring(0, 500) : undefined,
    };
  }

  private parseDate(value: unknown): string {
    if (value instanceof Date) {
      return value.toISOString().split('T')[0];
    }

    const str = String(value).trim();

    // ISO: YYYY-MM-DD
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

    // AR format: DD/MM/YYYY
    const arMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (arMatch) {
      return `${arMatch[3]}-${arMatch[2].padStart(2, '0')}-${arMatch[1].padStart(2, '0')}`;
    }

    // Try Date parse
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }

    return '';
  }

  private parseTimeString(time: string): number {
    const parts = time.split(':').map(Number);
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return 0;
  }

  private parseOptionalInt(value: unknown): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const n = parseInt(String(value), 10);
    return isNaN(n) || n <= 0 ? undefined : n;
  }
}
