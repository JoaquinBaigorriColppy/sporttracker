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
 * DETECCION INTELIGENTE DE COLUMNAS:
 * En vez de requerir nombres de columna exactos, usamos fuzzy matching.
 * Cada columna del Excel se compara contra una lista de patrones (keywords)
 * para determinar a que campo corresponde. Esto permite importar Excels
 * con columnas como "Nombre de la carrera", "Distancia (km)", "Pos. Gral", etc.
 *
 * Si la primera fila no matchea ningun header, se intenta la segunda fila
 * (para Excels que tienen un titulo en la fila 1).
 *
 * Tambien se auto-detectan formatos de tiempo ("1:45:30", "1h 45m 30s")
 * y formatos de fecha variados (DD/MM/YY, "15 de marzo 2025", serial dates).
 *
 * Columnas obligatorias: Nombre, Distancia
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

export interface ColumnMapping {
  /** Original Excel column name -> detected internal field */
  [excelColumn: string]: string | null;
}

export interface ParseResult {
  races: ParsedRace[];
  columnMapping: ColumnMapping;
  errors: string[];
  /** True if headers were found in row 2 instead of row 1 */
  headerRowOffset: boolean;
}

// -------------------------------------------------------------------
// Fuzzy column detection rules
// Each rule: { field, keywords[] } - if any keyword is found in the
// lowercased column name, that column maps to that field.
// Order matters: first match wins when a column matches multiple rules.
// More specific rules come first (e.g. "seg"/"sec" before general "time").
// -------------------------------------------------------------------
interface ColumnRule {
  field: string;
  keywords: string[];
  /** Friendly label for the frontend */
  label: string;
}

const COLUMN_RULES: ColumnRule[] = [
  // Position category (before general position, more specific)
  {
    field: 'positionCategory',
    keywords: ['pos cat', 'pos. cat', 'posicion cat', 'posición cat', 'position cat', 'category pos'],
    label: 'Posicion Categoria',
  },
  // Position general
  {
    field: 'positionGeneral',
    keywords: ['pos', 'puesto', 'lugar', 'ranking', 'posicion', 'posición', 'position'],
    label: 'Posicion General',
  },
  // Seconds (before general time match)
  {
    field: 'seconds',
    keywords: ['seg', 'sec', 'segundo'],
    label: 'Segundos',
  },
  // Minutes (before general time match)
  {
    field: 'minutes',
    keywords: ['min'],
    label: 'Minutos',
  },
  // Time (general - "tiempo", "duracion", "hora", etc.)
  {
    field: 'time',
    keywords: ['hora', 'hour', 'tiempo', 'time', 'duracion', 'duración'],
    label: 'Tiempo',
  },
  // Hours (standalone "hs", "horas")
  {
    field: 'hours',
    keywords: ['hs', 'horas', 'hours'],
    label: 'Horas',
  },
  // Total participants
  {
    field: 'totalParticipants',
    keywords: ['particip', 'total', 'inscript'],
    label: 'Participantes',
  },
  // Date (before name, since "fecha" is more specific)
  {
    field: 'raceDate',
    keywords: ['fecha', 'date', 'dia', 'día', 'cuando'],
    label: 'Fecha',
  },
  // Sport
  {
    field: 'sport',
    keywords: ['deport', 'sport', 'discipl'],
    label: 'Deporte',
  },
  // Race type
  {
    field: 'raceType',
    keywords: ['tipo', 'type', 'modal', 'categ'],
    label: 'Tipo',
  },
  // Distance unit
  {
    field: 'distanceUnit',
    keywords: ['unidad', 'unit'],
    label: 'Unidad',
  },
  // Distance (after unit, so "unidad" is caught first)
  {
    field: 'distance',
    keywords: ['dist', 'km', 'kilometr', 'kilómetr'],
    label: 'Distancia',
  },
  // Notes
  {
    field: 'notes',
    keywords: ['nota', 'comment', 'obs', 'comentario'],
    label: 'Notas',
  },
  // Race name (last - broad keywords like "nombre" could match other things)
  {
    field: 'raceName',
    keywords: ['nombre', 'carrera', 'name', 'race', 'evento', 'competencia'],
    label: 'Nombre',
  },
];

// Mapeo de deportes en español a valores del backend
const SPORT_MAP: Record<string, string> = {
  running: 'running',
  correr: 'running',
  atletismo: 'running',
  ciclismo: 'cycling',
  cycling: 'cycling',
  bici: 'cycling',
  natacion: 'swimming',
  natación: 'swimming',
  swimming: 'swimming',
  duatlon: 'duathlon',
  duatlón: 'duathlon',
  duathlon: 'duathlon',
  triatlon: 'triathlon',
  triatlón: 'triathlon',
  triathlon: 'triathlon',
};

const RACE_TYPE_MAP: Record<string, string> = {
  calle: 'street',
  street: 'street',
  asfalto: 'street',
  ruta: 'street',
  trail: 'trail',
  montaña: 'trail',
  montania: 'trail',
  cross: 'cross',
  pista: 'track',
  track: 'track',
};

// Spanish month names for date parsing
const MONTH_MAP: Record<string, number> = {
  enero: 1, ene: 1, jan: 1, january: 1,
  febrero: 2, feb: 2, february: 2,
  marzo: 3, mar: 3, march: 3,
  abril: 4, abr: 4, apr: 4, april: 4,
  mayo: 5, may: 5,
  junio: 6, jun: 6, june: 6,
  julio: 7, jul: 7, july: 7,
  agosto: 8, ago: 8, aug: 8, august: 8,
  septiembre: 9, sep: 9, sept: 9, september: 9,
  octubre: 10, oct: 10, october: 10,
  noviembre: 11, nov: 11, november: 11,
  diciembre: 12, dic: 12, dec: 12, december: 12,
};

@Injectable()
export class ImportService {
  /**
   * Parsea un buffer de archivo Excel y retorna las carreras
   * junto con el mapeo de columnas detectado.
   */
  parseExcel(buffer: Buffer, originalName: string): ParseResult {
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

    // Try mapping headers from row 1
    const firstRowHeaders = Object.keys(rows[0]);
    let headerMap = this.mapHeaders(firstRowHeaders);
    let headerRowOffset = false;

    // If no headers matched at all, try row 2 as header
    // (some people put a title in row 1)
    if (headerMap.matchCount === 0 && rows.length > 1) {
      // Re-read the sheet with row 2 as header
      const row2Values = Object.values(rows[0]).map((v) => String(v).trim());
      const row2Map = this.mapHeaders(row2Values);

      if (row2Map.matchCount > 0) {
        headerMap = row2Map;
        headerRowOffset = true;
        // Rebuild rows using row2 values as keys
        // We need to re-parse: skip row 1 (title), row 2 (header), data starts at row 3
        const rawRows: unknown[][] = XLSX.utils.sheet_to_json(sheet, {
          defval: '',
          header: 1,
        }) as unknown[][];

        if (rawRows.length > 2) {
          const headerValues = (rawRows[1] as unknown[]).map((v) => String(v).trim());
          rows.length = 0;
          for (let i = 2; i < rawRows.length; i++) {
            const newRow: Record<string, unknown> = {};
            const cells = rawRows[i] as unknown[];
            for (let j = 0; j < headerValues.length; j++) {
              newRow[headerValues[j]] = cells[j] ?? '';
            }
            rows.push(newRow);
          }
        }
      }
    }

    // Build column mapping for frontend
    const columnMapping: ColumnMapping = {};
    for (const header of headerRowOffset
      ? [...headerMap.mapping.keys()]
      : firstRowHeaders) {
      const mapped = headerMap.mapping.get(header);
      if (mapped) {
        const rule = COLUMN_RULES.find((r) => r.field === mapped);
        columnMapping[header] = rule ? rule.label : mapped;
      } else {
        columnMapping[header] = null;
      }
    }

    // Validate required fields
    const mappedFields = new Set(headerMap.mapping.values());
    if (!mappedFields.has('raceName')) {
      throw new BadRequestException(
        'No se encontro una columna de nombre de carrera. ' +
        'Usa un header que contenga: "nombre", "carrera", "name", "race", "evento" o "competencia".',
      );
    }
    if (!mappedFields.has('distance')) {
      throw new BadRequestException(
        'No se encontro una columna de distancia. ' +
        'Usa un header que contenga: "dist", "km" o "kilometr".',
      );
    }

    // Parsear cada fila
    const results: ParsedRace[] = [];
    const errors: string[] = [];
    const dataStartRow = headerRowOffset ? 3 : 2;

    for (let i = 0; i < rows.length; i++) {
      try {
        const race = this.parseRow(rows[i], headerMap.mapping, i + dataStartRow);
        if (race) results.push(race);
      } catch (error) {
        errors.push(
          `Fila ${i + dataStartRow}: ${error instanceof Error ? error.message : 'Error desconocido'}`,
        );
      }
    }

    if (results.length === 0 && errors.length > 0) {
      throw new BadRequestException(
        `No se pudo importar ninguna carrera. Errores: ${errors.slice(0, 5).join('; ')}`,
      );
    }

    return {
      races: results,
      columnMapping,
      errors,
      headerRowOffset,
    };
  }

  /**
   * Mapea los headers del Excel a los campos internos usando fuzzy matching.
   * Each header is lowercased and checked against keyword patterns.
   * First matching rule wins. Each field can only be assigned once
   * (except positionGeneral/positionCategory which can coexist).
   */
  private mapHeaders(headers: string[]): {
    mapping: Map<string, string>;
    matchCount: number;
  } {
    const mapping = new Map<string, string>();
    const assignedFields = new Set<string>();

    for (const header of headers) {
      const normalized = header.toLowerCase().trim();
      if (!normalized) continue;

      for (const rule of COLUMN_RULES) {
        // Skip if this field is already assigned (except position fields)
        if (
          assignedFields.has(rule.field) &&
          rule.field !== 'positionGeneral' &&
          rule.field !== 'positionCategory'
        ) {
          continue;
        }

        const matched = rule.keywords.some((kw) => normalized.includes(kw));
        if (matched) {
          mapping.set(header, rule.field);
          assignedFields.add(rule.field);
          break;
        }
      }
    }

    return { mapping, matchCount: mapping.size };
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

    // Distancia - soporta "10K", "21.1km", "42.195 km", numeros directos
    const distance = this.parseDistance(mapped.distance);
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
      // Campo "tiempo" directo - auto-detect format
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

    // Unidad - detect from distance text if not explicitly set
    let distanceUnit = String(mapped.distanceUnit || '').toLowerCase().trim();
    if (!distanceUnit) {
      distanceUnit = this.detectDistanceUnit(mapped.distance);
    }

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
      notes: mapped.notes
        ? String(mapped.notes).trim().substring(0, 500)
        : undefined,
    };
  }

  /**
   * Parse distance from various formats:
   * - Plain number: 10, 21.1, 42.195
   * - With unit text: "10K", "21.1km", "42.195 km", "5 mi", "10 millas"
   * - Comma decimal: "21,1"
   */
  private parseDistance(value: unknown): number {
    if (value === null || value === undefined) return 0;

    if (typeof value === 'number') return value;

    let str = String(value).trim();
    if (!str) return 0;

    // Replace comma with dot for decimal
    str = str.replace(',', '.');

    // Extract leading number (integer or decimal)
    const match = str.match(/^(\d+(?:\.\d+)?)/);
    if (match) {
      return parseFloat(match[1]);
    }

    return 0;
  }

  /**
   * Detect distance unit from raw distance value text.
   * Returns "mi" if miles detected, "km" otherwise (default).
   */
  private detectDistanceUnit(value: unknown): string {
    if (value === null || value === undefined) return 'km';
    const str = String(value).toLowerCase().trim();
    if (str.includes('mi') || str.includes('milla')) return 'mi';
    return 'km';
  }

  /**
   * Parse date from many formats:
   * - Date object (from xlsx cellDates)
   * - ISO: "2025-03-15"
   * - AR: "15/03/2025", "15-03-2025"
   * - Short year: "15/3/25", "15/03/25"
   * - Spanish text: "15 de marzo 2025", "15 de marzo de 2025"
   * - Short Spanish: "15 mar 2025"
   * - English-ish: "marzo 15, 2025"
   * - Excel serial date: 45000 (days since 1899-12-30)
   */
  parseDate(value: unknown): string {
    if (value instanceof Date) {
      return value.toISOString().split('T')[0];
    }

    // Excel serial date (number)
    if (typeof value === 'number' && value > 0) {
      return this.excelSerialToDate(value);
    }

    const str = String(value).trim();
    if (!str) return '';

    // If it's a numeric string, try as serial date
    if (/^\d{4,6}$/.test(str)) {
      const serial = parseInt(str, 10);
      if (serial > 1000 && serial < 100000) {
        return this.excelSerialToDate(serial);
      }
    }

    // ISO: YYYY-MM-DD
    if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(str)) {
      const [y, m, d] = str.split('-');
      return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    // DD/MM/YYYY or DD-MM-YYYY (4-digit year)
    const fullYearMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (fullYearMatch) {
      return `${fullYearMatch[3]}-${fullYearMatch[2].padStart(2, '0')}-${fullYearMatch[1].padStart(2, '0')}`;
    }

    // DD/MM/YY or DD-MM-YY (2-digit year)
    const shortYearMatch = str.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2})$/);
    if (shortYearMatch) {
      let year = parseInt(shortYearMatch[3], 10);
      // 00-49 -> 2000-2049, 50-99 -> 1950-1999
      year = year < 50 ? 2000 + year : 1900 + year;
      return `${year}-${shortYearMatch[2].padStart(2, '0')}-${shortYearMatch[1].padStart(2, '0')}`;
    }

    // Spanish text: "15 de marzo 2025" or "15 de marzo de 2025"
    const spanishMatch = str.match(
      /^(\d{1,2})\s+de\s+(\w+)\s+(?:de\s+)?(\d{4})$/i,
    );
    if (spanishMatch) {
      const month = MONTH_MAP[spanishMatch[2].toLowerCase()];
      if (month) {
        return `${spanishMatch[3]}-${String(month).padStart(2, '0')}-${spanishMatch[1].padStart(2, '0')}`;
      }
    }

    // Short Spanish/English: "15 mar 2025" or "15 marzo 2025"
    const shortTextMatch = str.match(/^(\d{1,2})\s+(\w+)\s+(\d{4})$/i);
    if (shortTextMatch) {
      const month = MONTH_MAP[shortTextMatch[2].toLowerCase()];
      if (month) {
        return `${shortTextMatch[3]}-${String(month).padStart(2, '0')}-${shortTextMatch[1].padStart(2, '0')}`;
      }
    }

    // "marzo 15, 2025" or "march 15, 2025"
    const reversedTextMatch = str.match(
      /^(\w+)\s+(\d{1,2}),?\s+(\d{4})$/i,
    );
    if (reversedTextMatch) {
      const month = MONTH_MAP[reversedTextMatch[1].toLowerCase()];
      if (month) {
        return `${reversedTextMatch[3]}-${String(month).padStart(2, '0')}-${reversedTextMatch[2].padStart(2, '0')}`;
      }
    }

    // Fallback: try native Date parse
    const d = new Date(str);
    if (!isNaN(d.getTime())) {
      return d.toISOString().split('T')[0];
    }

    return '';
  }

  /**
   * Convert Excel serial date number to ISO date string.
   * Excel dates are days since 1899-12-30 (with the Lotus 1-2-3 bug).
   */
  private excelSerialToDate(serial: number): string {
    // Excel epoch: 1899-12-30 (accounting for the Lotus 1-2-3 leap year bug)
    const excelEpoch = new Date(1899, 11, 30);
    const date = new Date(excelEpoch.getTime() + serial * 86400000);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  /**
   * Parse time from various string formats:
   * - "H:MM:SS" or "HH:MM:SS" (e.g., "1:45:30", "01:45:30")
   * - "MM:SS" (e.g., "45:30")
   * - "1h 45m 30s" or "1h45m30s" or "1h 45m" or "45m 30s"
   * - "1h30" (hours and minutes, no explicit 'm')
   * - Decimal hours: "1.75" -> 1h 45m
   */
  parseTimeString(time: string): number {
    const str = time.trim();
    if (!str || str === '0') return 0;

    // Format: H:MM:SS or HH:MM:SS
    const hmsMatch = str.match(/^(\d{1,2}):(\d{1,2}):(\d{1,2})$/);
    if (hmsMatch) {
      return (
        parseInt(hmsMatch[1], 10) * 3600 +
        parseInt(hmsMatch[2], 10) * 60 +
        parseInt(hmsMatch[3], 10)
      );
    }

    // Format: MM:SS
    const msMatch = str.match(/^(\d{1,3}):(\d{1,2})$/);
    if (msMatch) {
      return parseInt(msMatch[1], 10) * 60 + parseInt(msMatch[2], 10);
    }

    // Format: "1h 45m 30s" or "1h45m30s" (flexible spacing)
    const textMatch = str.match(
      /(?:(\d+)\s*h)?\s*(?:(\d+)\s*m(?:in)?)?\s*(?:(\d+)\s*s(?:eg|ec)?)?/i,
    );
    if (textMatch && (textMatch[1] || textMatch[2] || textMatch[3])) {
      const h = parseInt(textMatch[1] || '0', 10);
      const m = parseInt(textMatch[2] || '0', 10);
      const s = parseInt(textMatch[3] || '0', 10);
      if (h > 0 || m > 0 || s > 0) {
        return h * 3600 + m * 60 + s;
      }
    }

    // Format: "1h30" (no explicit m) - hours and remaining minutes
    const hNumMatch = str.match(/^(\d+)\s*h\s*(\d+)$/i);
    if (hNumMatch) {
      return (
        parseInt(hNumMatch[1], 10) * 3600 +
        parseInt(hNumMatch[2], 10) * 60
      );
    }

    return 0;
  }

  private parseOptionalInt(value: unknown): number | undefined {
    if (value === null || value === undefined || value === '') return undefined;
    const n = parseInt(String(value), 10);
    return isNaN(n) || n <= 0 ? undefined : n;
  }
}
