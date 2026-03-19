"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Calendar,
  Plus,
  X,
  Search,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";
import { api, type RaceCalendarItem, type CreateCalendarRace } from "../../../../lib/api";

/* ─── Types (frontend display) ─── */

type TipoCarrera = "Calle" | "Trail" | "Cross" | "Duatlon" | "Ciclismo" | "Natacion" | "Triatlon";
type Deporte = "Running" | "Ciclismo" | "Natacion" | "Duatlon" | "Triatlon";

interface Distancia {
  valor: number;
  etiqueta: string;
}

/* ─── Mapping helpers: frontend (Spanish) <-> backend (English) ─── */

const TIPO_TO_RACE_TYPE: Record<TipoCarrera, string> = {
  Calle: "street",
  Trail: "trail",
  Cross: "cross",
  Duatlon: "duathlon",
  Ciclismo: "cycling",
  Natacion: "swimming",
  Triatlon: "triathlon",
};

const RACE_TYPE_TO_TIPO: Record<string, TipoCarrera> = Object.fromEntries(
  Object.entries(TIPO_TO_RACE_TYPE).map(([k, v]) => [v, k as TipoCarrera])
) as Record<string, TipoCarrera>;

const DEPORTE_TO_SPORT: Record<Deporte, string> = {
  Running: "running",
  Ciclismo: "cycling",
  Natacion: "swimming",
  Duatlon: "duathlon",
  Triatlon: "triathlon",
};

const SPORT_TO_DEPORTE: Record<string, Deporte> = Object.fromEntries(
  Object.entries(DEPORTE_TO_SPORT).map(([k, v]) => [v, k as Deporte])
) as Record<string, Deporte>;

/* ─── Constants ─── */

const TIPOS_CARRERA: TipoCarrera[] = ["Calle", "Trail", "Cross", "Duatlon", "Ciclismo", "Natacion", "Triatlon"];
const DEPORTES: Deporte[] = ["Running", "Ciclismo", "Natacion", "Duatlon", "Triatlon"];
const SPORT_FILTERS: Array<Deporte | "Todas"> = ["Todas", ...DEPORTES];

const BADGE_COLORS: Record<TipoCarrera, string> = {
  Calle: "bg-primary/10 text-primary",
  Trail: "bg-success/10 text-success",
  Cross: "bg-warning/10 text-warning",
  Duatlon: "bg-accent/10 text-accent",
  Ciclismo: "bg-primary-light/10 text-primary-light",
  Natacion: "bg-primary/10 text-primary",
  Triatlon: "bg-danger/10 text-danger",
};

const SPORT_COLORS: Record<Deporte, string> = {
  Running: "bg-primary/10 text-primary",
  Ciclismo: "bg-success/10 text-success",
  Natacion: "bg-primary-light/10 text-primary-light",
  Duatlon: "bg-accent/10 text-accent",
  Triatlon: "bg-danger/10 text-danger",
};

/* ─── Helpers ─── */

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** Map a backend RaceCalendarItem to the display shape used in cards */
function mapToDisplay(item: RaceCalendarItem) {
  return {
    id: item.id,
    nombre: item.name,
    fecha: item.eventDate.slice(0, 10), // ensure YYYY-MM-DD
    tipo: RACE_TYPE_TO_TIPO[item.raceType] ?? ("Calle" as TipoCarrera),
    deporte: SPORT_TO_DEPORTE[item.sportCategory] ?? ("Running" as Deporte),
    distancias: item.distances.map((d) => ({
      valor: d.distance,
      etiqueta: d.label,
    })),
    ubicacion: item.location,
    provincia: item.province ?? "",
    descripcion: item.description ?? "",
    url: item.externalUrl ?? "",
  };
}

type DisplayCarrera = ReturnType<typeof mapToDisplay>;

/* ─── Empty form state ─── */

function emptyForm() {
  return {
    nombre: "",
    fecha: "",
    tipo: "Calle" as TipoCarrera,
    deporte: "Running" as Deporte,
    distancias: [] as Distancia[],
    ubicacion: "",
    provincia: "",
    descripcion: "",
    url: "",
  };
}

/* ═══════════════════════════════════════ Page ═══════════════════════════════════════ */

export default function CalendarioPage() {
  /* ─── State: races from backend ─── */
  const [carreras, setCarreras] = useState<DisplayCarrera[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /* ─── State: modal ─── */
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [distInput, setDistInput] = useState({ valor: "", etiqueta: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  /* ─── State: filters ─── */
  const [sportFilter, setSportFilter] = useState<Deporte | "Todas">("Todas");
  const [typeFilter, setTypeFilter] = useState<TipoCarrera | "">("");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  /* ─── State: expanded card ─── */
  const [expandedId, setExpandedId] = useState<string | null>(null);

  /* ─── Fetch races from backend ─── */
  const fetchRaces = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getCalendar();
      setCarreras(data.map(mapToDisplay));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar las carreras");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRaces();
  }, [fetchRaces]);

  /* ─── Client-side filtered list ─── */
  const filtered = useMemo(() => {
    let result = [...carreras];

    if (sportFilter !== "Todas") {
      result = result.filter((c) => c.deporte === sportFilter);
    }
    if (typeFilter) {
      result = result.filter((c) => c.tipo === typeFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((c) => c.nombre.toLowerCase().includes(q));
    }
    if (dateFrom) {
      result = result.filter((c) => c.fecha >= dateFrom);
    }
    if (dateTo) {
      result = result.filter((c) => c.fecha <= dateTo);
    }

    result.sort((a, b) => a.fecha.localeCompare(b.fecha));
    return result;
  }, [carreras, sportFilter, typeFilter, searchQuery, dateFrom, dateTo]);

  /* ─── Handlers: form ─── */

  function handleAddDistancia() {
    const val = parseFloat(distInput.valor);
    if (!val || !distInput.etiqueta.trim()) return;
    setForm((prev) => ({
      ...prev,
      distancias: [...prev.distancias, { valor: val, etiqueta: distInput.etiqueta.trim() }],
    }));
    setDistInput({ valor: "", etiqueta: "" });
  }

  function handleRemoveDistancia(idx: number) {
    setForm((prev) => ({
      ...prev,
      distancias: prev.distancias.filter((_, i) => i !== idx),
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim() || !form.fecha || !form.ubicacion.trim()) return;

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload: CreateCalendarRace = {
        name: form.nombre.trim(),
        eventDate: form.fecha,
        raceType: TIPO_TO_RACE_TYPE[form.tipo],
        sportCategory: DEPORTE_TO_SPORT[form.deporte],
        distances: form.distancias.map((d) => ({
          distance: d.valor,
          unit: "km",
          label: d.etiqueta,
        })),
        location: form.ubicacion.trim(),
        province: form.provincia.trim() || undefined,
        description: form.descripcion.trim() || undefined,
        externalUrl: form.url.trim() || undefined,
      };

      await api.createCalendarRace(payload);

      // Refresh list from backend
      await fetchRaces();

      setForm(emptyForm());
      setDistInput({ valor: "", etiqueta: "" });
      setShowModal(false);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Error al guardar la carrera");
    } finally {
      setSubmitting(false);
    }
  }

  function handleCloseModal() {
    setShowModal(false);
    setForm(emptyForm());
    setDistInput({ valor: "", etiqueta: "" });
    setSubmitError(null);
  }

  /* ═══════════════════════════════════════ JSX ═══════════════════════════════════════ */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Calendario de carreras</h1>
          <p className="mt-1 text-muted-foreground">
            Explora y agrega competencias
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm
                     font-semibold text-white hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" />
          Agregar carrera
        </button>
      </div>

      {/* ─── Filter bar ─── */}
      <div className="space-y-3">
        {/* Sport chips */}
        <div className="flex flex-wrap gap-2">
          {SPORT_FILTERS.map((sport) => (
            <button
              key={sport}
              onClick={() => setSportFilter(sport)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium
                ${
                  sportFilter === sport
                    ? "border-primary bg-primary text-white"
                    : "border-border hover:bg-muted"
                }`}
            >
              {sport}
            </button>
          ))}
        </div>

        {/* Second row: type, dates, search */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Race type dropdown */}
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as TipoCarrera | "")}
            className="rounded-lg border border-border bg-card px-3 py-2 text-sm
                       text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          >
            <option value="">Todos los tipos</option>
            {TIPOS_CARRERA.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {/* Date from */}
          <div className="flex items-center gap-1.5">
            <label className="text-xs text-muted-foreground">Desde</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm
                         text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {/* Date to */}
          <div className="flex items-center gap-1.5">
            <label className="text-xs text-muted-foreground">Hasta</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="rounded-lg border border-border bg-card px-3 py-2 text-sm
                         text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>

          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar por nombre..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-border bg-card py-2 pl-9 pr-3 text-sm
                         text-foreground placeholder:text-muted-foreground
                         focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
        </div>
      </div>

      {/* ─── Loading state ─── */}
      {loading && (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
          <span className="ml-3 text-muted-foreground">Cargando carreras...</span>
        </div>
      )}

      {/* ─── Error state ─── */}
      {!loading && error && (
        <div className="rounded-xl border border-danger/30 bg-danger/5 p-6 text-center">
          <p className="text-danger font-medium">{error}</p>
          <button
            onClick={fetchRaces}
            className="mt-3 rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
          >
            Reintentar
          </button>
        </div>
      )}

      {/* ─── Race cards grid ─── */}
      {!loading && !error && (
        <>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Calendar className="mb-3 h-12 w-12 text-muted-foreground/40" />
                <p className="text-muted-foreground">
                  No hay carreras que coincidan con los filtros.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Proba cambiando los filtros o agrega una nueva carrera.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filtered.map((carrera) => {
                const isExpanded = expandedId === carrera.id;
                return (
                  <div
                    key={carrera.id}
                    className="rounded-xl border border-border bg-card p-5 transition-shadow hover:shadow-md"
                  >
                    {/* Card header */}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : carrera.id)}
                      className="flex w-full items-start justify-between text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold leading-tight">{carrera.nombre}</h3>
                        <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(carrera.fecha)}
                        </p>
                      </div>
                      {isExpanded ? (
                        <ChevronUp className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                      )}
                    </button>

                    {/* Badges */}
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_COLORS[carrera.tipo]}`}>
                        {carrera.tipo}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${SPORT_COLORS[carrera.deporte]}`}>
                        {carrera.deporte}
                      </span>
                      {carrera.distancias.map((d, i) => (
                        <span
                          key={i}
                          className="rounded-full border border-border px-2.5 py-0.5 text-xs font-medium text-muted-foreground"
                        >
                          {d.etiqueta}
                        </span>
                      ))}
                    </div>

                    {/* Location */}
                    <p className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-3.5 w-3.5" />
                      {carrera.ubicacion}
                      {carrera.provincia ? `, ${carrera.provincia}` : ""}
                    </p>

                    {/* Expanded details */}
                    {isExpanded && (
                      <div className="mt-4 space-y-3 border-t border-border pt-4">
                        {carrera.descripcion && (
                          <p className="text-sm text-muted-foreground">{carrera.descripcion}</p>
                        )}
                        {carrera.url && (
                          <a
                            href={carrera.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            Sitio web
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ═══════════════════════ Modal: Agregar carrera ═══════════════════════ */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 pt-16">
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
            {/* Modal header */}
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Agregar carrera</h2>
              <button
                onClick={handleCloseModal}
                className="rounded-lg p-1 hover:bg-muted"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            {/* Submit error */}
            {submitError && (
              <div className="mb-4 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger">
                {submitError}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Nombre */}
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Nombre de la carrera <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={(e) => setForm((p) => ({ ...p, nombre: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Ej: Maraton de Buenos Aires"
                />
              </div>

              {/* Fecha */}
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Fecha <span className="text-danger">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={form.fecha}
                  onChange={(e) => setForm((p) => ({ ...p, fecha: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              </div>

              {/* Tipo + Deporte row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Tipo de carrera</label>
                  <select
                    value={form.tipo}
                    onChange={(e) => setForm((p) => ({ ...p, tipo: e.target.value as TipoCarrera }))}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    {TIPOS_CARRERA.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Deporte</label>
                  <select
                    value={form.deporte}
                    onChange={(e) => setForm((p) => ({ ...p, deporte: e.target.value as Deporte }))}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-primary/30"
                  >
                    {DEPORTES.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Distancias */}
              <div>
                <label className="mb-1 block text-sm font-medium">Distancias</label>
                {form.distancias.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {form.distancias.map((d, i) => (
                      <span
                        key={i}
                        className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-0.5 text-xs"
                      >
                        {d.etiqueta} ({d.valor} km)
                        <button
                          type="button"
                          onClick={() => handleRemoveDistancia(i)}
                          className="ml-0.5 hover:text-danger"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    placeholder="Km"
                    value={distInput.valor}
                    onChange={(e) => setDistInput((p) => ({ ...p, valor: e.target.value }))}
                    className="w-24 rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <input
                    type="text"
                    placeholder="Etiqueta (ej: 10K)"
                    value={distInput.etiqueta}
                    onChange={(e) => setDistInput((p) => ({ ...p, etiqueta: e.target.value }))}
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <button
                    type="button"
                    onClick={handleAddDistancia}
                    className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-muted"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Ubicacion */}
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Ubicacion <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.ubicacion}
                  onChange={(e) => setForm((p) => ({ ...p, ubicacion: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Ej: Buenos Aires"
                />
              </div>

              {/* Provincia */}
              <div>
                <label className="mb-1 block text-sm font-medium">Provincia</label>
                <input
                  type="text"
                  value={form.provincia}
                  onChange={(e) => setForm((p) => ({ ...p, provincia: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Ej: Buenos Aires"
                />
              </div>

              {/* Descripcion */}
              <div>
                <label className="mb-1 block text-sm font-medium">Descripcion</label>
                <textarea
                  rows={3}
                  value={form.descripcion}
                  onChange={(e) => setForm((p) => ({ ...p, descripcion: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="Informacion adicional sobre la carrera..."
                />
              </div>

              {/* URL */}
              <div>
                <label className="mb-1 block text-sm font-medium">URL externa</label>
                <input
                  type="url"
                  value={form.url}
                  onChange={(e) => setForm((p) => ({ ...p, url: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:outline-none focus:ring-2 focus:ring-primary/30"
                  placeholder="https://..."
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={submitting}
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? "Guardando..." : "Guardar carrera"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
