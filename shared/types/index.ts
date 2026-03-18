// ===========================================
// SportTracker - Tipos Compartidos
// ===========================================
// Estos tipos se usan tanto en el frontend como en el backend.
// Al estar en un paquete compartido, si cambias un tipo aca,
// TypeScript te avisa en ambos lados si algo se rompe.

// --- Deportes ---
export enum Sport {
  RUNNING = 'running',
  CYCLING = 'cycling',
  SWIMMING = 'swimming',
  DUATHLON = 'duathlon',
  TRIATHLON = 'triathlon',
}

// --- Tipos de Carrera ---
// Cada deporte tiene subtipos. Por ejemplo, running puede ser
// en calle, trail (montaña), cross (campo traviesa), etc.
export enum RaceType {
  // Running
  STREET = 'street',         // Calle / asfalto
  TRAIL = 'trail',           // Montaña / sendero
  CROSS = 'cross',           // Campo traviesa
  TRACK = 'track',           // Pista de atletismo

  // Cycling
  ROAD_CYCLING = 'road_cycling',  // Ruta
  MTB = 'mtb',                    // Mountain bike

  // Swimming
  POOL = 'pool',                  // Pileta
  OPEN_WATER = 'open_water',      // Aguas abiertas

  // Multisport
  DUATHLON = 'duathlon',          // Running + Cycling
  TRIATHLON = 'triathlon',        // Swimming + Cycling + Running
}

// --- Distancia de una carrera ---
// Una carrera puede tener multiples distancias (ej: 5K, 10K, 21K)
export interface RaceDistance {
  distance: number;
  unit: 'km' | 'm' | 'mi';
  label: string; // Ej: "5K", "Media Maraton", "Ironman"
}

// --- Estado de inscripcion en equipo ---
export enum SignupStatus {
  SIGNED_UP = 'signed_up',     // Anotado
  CONFIRMED = 'confirmed',     // Confirmado
  COMPLETED = 'completed',     // Completada
  DNS = 'dns',                 // Did Not Start (no largo)
  DNF = 'dnf',                 // Did Not Finish (no termino)
}

// --- Rol en equipo ---
export enum TeamRole {
  ADMIN = 'admin',
  MEMBER = 'member',
}

// --- Fuente de datos de una carrera ---
export enum RaceSource {
  MANUAL = 'manual',
  CLUB_DE_CORREDORES = 'clubdecorredores',
  SPORT_FACILITIES = 'sportfacilities',
}

// --- Fuente de importacion de historial ---
export enum ImportSource {
  MANUAL = 'manual',
  EXCEL = 'excel',
  GOOGLE_SHEETS = 'google_sheets',
}

// --- Interfaces de entidades (para el frontend) ---

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  alias?: string;
  avatarUrl?: string;
  bio?: string;
  yearsExperience: number;
  preferredSports: Sport[];
  createdAt: string;
}

export interface RaceCalendar {
  id: string;
  name: string;
  eventDate: string;
  raceType: RaceType;
  sportCategory: Sport;
  distances: RaceDistance[];
  location: string;
  province?: string;
  country: string;
  description?: string;
  externalUrl?: string;
  source: RaceSource;
  isPublic: boolean;
  createdBy?: string;
  createdAt: string;
}

export interface RaceHistory {
  id: string;
  userId: string;
  raceCalendarId?: string;
  raceName: string;
  raceDate: string;
  sport: Sport;
  raceType?: RaceType;
  distance: number;
  distanceUnit: 'km' | 'm' | 'mi';
  timeSeconds: number;
  paceSeconds?: number;
  positionGeneral?: number;
  positionCategory?: number;
  totalParticipants?: number;
  notes?: string;
  importedFrom: ImportSource;
  createdAt: string;
}

export interface Team {
  id: string;
  name: string;
  description?: string;
  avatarUrl?: string;
  createdBy: string;
  inviteCode: string;
  isPublic: boolean;
  createdAt: string;
  memberCount?: number;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId: string;
  role: TeamRole;
  joinedAt: string;
  user?: User;
}

export interface TeamRaceSignup {
  id: string;
  teamId: string;
  raceCalendarId: string;
  userId: string;
  selectedDistance?: number;
  status: SignupStatus;
  resultTimeSeconds?: number;
  resultPosition?: number;
  notes?: string;
  user?: User;
  race?: RaceCalendar;
}

// --- DTOs de respuesta de stats ---

export interface UserStats {
  totalRaces: number;
  totalDistance: number;
  racesByYear: Record<number, number>;
  racesBySport: Record<Sport, number>;
}

export interface PersonalRecord {
  sport: Sport;
  distance: number;
  distanceUnit: string;
  bestTimeSeconds: number;
  bestPaceSeconds: number;
  raceDate: string;
  raceName: string;
}
