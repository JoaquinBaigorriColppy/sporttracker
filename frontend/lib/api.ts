/**
 * Cliente API para comunicarse con el backend NestJS
 *
 * FLUJO DE AUTENTICACION:
 * - Las cookies httpOnly se envian automaticamente por el navegador
 * - Para las API routes de Next.js (/api/auth/*), no necesitamos token
 * - Para llamadas directas al backend, el proxy de Next.js agrega el token
 *
 * Usamos un wrapper sobre fetch que:
 * 1. Agrega Content-Type automaticamente
 * 2. Maneja errores de forma consistente
 * 3. Redirige a /login si recibe 401 (token expirado)
 */

const API_BASE = '/api';

interface ApiError {
  message: string;
  statusCode: number;
}

class ApiClient {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const url = `${API_BASE}${endpoint}`;

    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (res.status === 401) {
      // Token expirado o invalido -> redirigir a login
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      throw new Error('No autorizado');
    }

    if (!res.ok) {
      const error: ApiError = await res.json().catch(() => ({
        message: 'Error del servidor',
        statusCode: res.status,
      }));
      throw new Error(error.message);
    }

    // Algunos endpoints devuelven 204 No Content
    if (res.status === 204) return undefined as T;

    return res.json();
  }

  // --- Auth ---
  async login(email: string, password: string) {
    return this.request<{ user: { id: string; email: string; firstName: string; lastName: string } }>(
      '/auth/login',
      { method: 'POST', body: JSON.stringify({ email, password }) },
    );
  }

  async register(data: { email: string; password: string; firstName: string; lastName: string }) {
    return this.request<{ id: string; email: string; firstName: string; lastName: string }>(
      '/auth/register',
      { method: 'POST', body: JSON.stringify(data) },
    );
  }

  async logout() {
    return this.request<{ message: string }>('/auth/logout', { method: 'POST' });
  }

  // --- Proxy al backend (estas rutas pasan por Next.js API routes que agregan el JWT) ---
  // Para las rutas que van directo al backend, necesitamos un proxy

  // --- Races Calendar ---
  async getCalendar(filters?: {
    sport?: string;
    type?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
  }) {
    const params = new URLSearchParams();
    if (filters?.sport) params.set('sport', filters.sport);
    if (filters?.type) params.set('type', filters.type);
    if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom);
    if (filters?.dateTo) params.set('dateTo', filters.dateTo);
    if (filters?.search) params.set('search', filters.search);
    const qs = params.toString();
    return this.request<RaceCalendarItem[]>(`/races/calendar${qs ? `?${qs}` : ''}`);
  }

  async createCalendarRace(data: CreateCalendarRace) {
    return this.request<RaceCalendarItem>('/races/calendar', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // --- Race History ---
  async getHistory(filters?: { sport?: string }) {
    const params = new URLSearchParams();
    if (filters?.sport) params.set('sport', filters.sport);
    const qs = params.toString();
    return this.request<RaceHistoryItem[]>(`/races/history${qs ? `?${qs}` : ''}`);
  }

  async createHistoryRace(data: CreateHistoryRace) {
    return this.request<RaceHistoryItem>('/races/history', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async importHistoryBatch(data: CreateHistoryRace[]) {
    return this.request<RaceHistoryItem[]>('/races/history/import', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  /**
   * Sube un archivo Excel al backend para parseo.
   * Retorna un preview de las carreras detectadas.
   * Usa FormData (no JSON) porque es un file upload.
   */
  async uploadExcel(file: File): Promise<ExcelPreview> {
    const formData = new FormData();
    formData.append('file', file);

    const res = await fetch('/api/import/excel', {
      method: 'POST',
      body: formData,
      // NO agregar Content-Type: el browser lo agrega con boundary
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ message: 'Error al procesar el archivo' }));
      throw new Error(error.message);
    }

    return res.json();
  }

  /**
   * Confirma la importacion de carreras parseadas del Excel.
   */
  async confirmExcelImport(races: CreateHistoryRace[]) {
    return this.request<{ imported: number; races: RaceHistoryItem[] }>(
      '/import/excel/confirm',
      { method: 'POST', body: JSON.stringify({ races }) },
    );
  }

  async deleteHistoryRace(id: string) {
    return this.request<void>(`/races/history/${id}`, { method: 'DELETE' });
  }

  // --- Stats ---
  async getStatsSummary() {
    return this.request<StatsSummary>('/stats/summary');
  }

  async getRecords(sport?: string) {
    const qs = sport ? `?sport=${sport}` : '';
    return this.request<PersonalRecord[]>(`/stats/records${qs}`);
  }

  async getProgression(distance: number, sport?: string) {
    const params = new URLSearchParams({ distance: String(distance) });
    if (sport) params.set('sport', sport);
    return this.request<RaceHistoryItem[]>(`/stats/progression?${params}`);
  }

  // --- Teams ---
  async getTeams() {
    return this.request<TeamItem[]>('/teams');
  }

  async createTeam(data: { name: string; description?: string; isPublic?: boolean }) {
    return this.request<TeamItem>('/teams', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getTeamDetail(id: string) {
    return this.request<TeamDetail>(`/teams/${id}`);
  }

  async joinTeam(inviteCode: string) {
    return this.request<{ message: string }>('/teams/join', {
      method: 'POST',
      body: JSON.stringify({ inviteCode }),
    });
  }

  async leaveTeam(id: string) {
    return this.request<void>(`/teams/${id}/leave`, { method: 'DELETE' });
  }

  async signupForRace(teamId: string, raceId: string, data: { selectedDistance?: number; notes?: string }) {
    return this.request<unknown>(`/teams/${teamId}/races/${raceId}/signup`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateRaceResult(teamId: string, raceId: string, data: { status: string; resultTimeSeconds?: number; resultPosition?: number }) {
    return this.request<unknown>(`/teams/${teamId}/races/${raceId}/result`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // --- User Profile ---
  async getProfile() {
    return this.request<UserProfile>('/users/profile');
  }

  async updateProfile(data: Partial<UserProfile>) {
    return this.request<UserProfile>('/users/profile', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
  }

  // --- News ---
  async getNews(options?: { sport?: string; limit?: number; offset?: number }) {
    const params = new URLSearchParams();
    if (options?.sport) params.set('sport', options.sport);
    if (options?.limit) params.set('limit', String(options.limit));
    if (options?.offset) params.set('offset', String(options.offset));
    const qs = params.toString();
    return this.request<{ articles: NewsArticle[]; total: number }>(`/news${qs ? `?${qs}` : ''}`);
  }

  async refreshNews() {
    return this.request<{ newArticles: number }>('/news/refresh', { method: 'POST' });
  }

  // --- Scraper ---
  async runScraper() {
    return this.request<{ clubDeCorredores: number; sportFacilities: number }>('/scraper/run', { method: 'POST' });
  }
}

// --- Types ---

export interface RaceCalendarItem {
  id: string;
  name: string;
  eventDate: string;
  raceType: string;
  sportCategory: string;
  distances: { distance: number; unit: string; label: string }[];
  location: string;
  province?: string;
  country: string;
  description?: string;
  externalUrl?: string;
  source: string;
  isPublic: boolean;
  createdAt: string;
}

export interface CreateCalendarRace {
  name: string;
  eventDate: string;
  raceType: string;
  sportCategory: string;
  distances: { distance: number; unit: string; label: string }[];
  location: string;
  province?: string;
  description?: string;
  externalUrl?: string;
}

export interface RaceHistoryItem {
  id: string;
  raceName: string;
  raceDate: string;
  sport: string;
  raceType?: string;
  distance: number;
  distanceUnit: string;
  timeSeconds: number;
  paceSeconds?: number;
  positionGeneral?: number;
  positionCategory?: number;
  totalParticipants?: number;
  notes?: string;
  importedFrom?: string;
  createdAt: string;
}

export interface CreateHistoryRace {
  raceName: string;
  raceDate: string;
  sport?: string;
  raceType?: string;
  distance: number;
  distanceUnit?: string;
  timeSeconds: number;
  positionGeneral?: number;
  positionCategory?: number;
  totalParticipants?: number;
  notes?: string;
}

export interface StatsSummary {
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
  raceDate: string;
  raceName: string;
}

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  alias?: string;
  avatarUrl?: string;
  bio?: string;
  yearsExperience: number;
  preferredSports: string[];
}

export interface TeamItem {
  id: string;
  name: string;
  description?: string;
  isPublic: boolean;
  inviteCode: string;
  memberCount: number;
  role: string;
  createdAt: string;
}

export interface TeamDetail extends TeamItem {
  members: { id: string; name: string; role: string; joinedAt: string }[];
  races: {
    id: string;
    name: string;
    date: string;
    location: string;
    distances: string[];
    signups: {
      memberId: string;
      memberName: string;
      distance: string;
      status: string;
      resultTime?: string;
      resultPosition?: number;
    }[];
  }[];
}

export interface ExcelPreview {
  fileName: string;
  totalRows: number;
  preview: ParsedExcelRace[];
  allData: ParsedExcelRace[];
}

export interface ParsedExcelRace {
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

export interface NewsArticle {
  id: string;
  title: string;
  summary?: string;
  url: string;
  imageUrl?: string;
  source: string;
  sport: string;
  publishedAt: string;
}

export const api = new ApiClient();
