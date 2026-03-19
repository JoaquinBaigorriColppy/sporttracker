"use client";

import { useState, useMemo, useEffect, useCallback } from "react";
import {
  Flag,
  Calendar,
  Plus,
  X,
  Search,
  MapPin,
  ExternalLink,
  Eye,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronDown,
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

const PAGE_SIZE = 20;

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

/** Map a backend RaceCalendarItem to the display shape used in the table */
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

type SortField = "fecha" | "nombre" | "deporte" | "tipo" | "ubicacion";
type SortDir = "asc" | "desc";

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

  /* ─── State: create modal ─── */
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [distInput, setDistInput] = useState({ valor: "", etiqueta: "" });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  /* ─── State: detail panel ─── */
  const [detailRace, setDetailRace] = useState<DisplayCarrera | null>(null);

  /* ─── State: filters ─── */
  const [sportFilter, setSportFilter] = useState<Deporte | "Todas">("Todas");
  const [typeFilter, setTypeFilter] = useState<TipoCarrera | "">("");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  /* ─── State: sorting ─── */
  const [sortField, setSortField] = useState<SortField>("fecha");
  const [sortDir, setSortDir] = useState<SortDir>("asc");

  /* ─── State: pagination ─── */
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  /* ─── State: mobile expanded rows ─── */
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);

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

  /* ─── Client-side filtered + sorted list ─── */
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

    // Sort
    result.sort((a, b) => {
      let cmp = 0;
      if (sortField === "fecha") {
        cmp = a.fecha.localeCompare(b.fecha);
      } else if (sortField === "nombre") {
        cmp = a.nombre.localeCompare(b.nombre);
      } else if (sortField === "deporte") {
        cmp = a.deporte.localeCompare(b.deporte);
      } else if (sortField === "tipo") {
        cmp = a.tipo.localeCompare(b.tipo);
      } else if (sortField === "ubicacion") {
        cmp = a.ubicacion.localeCompare(b.ubicacion);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    return result;
  }, [carreras, sportFilter, typeFilter, searchQuery, dateFrom, dateTo, sortField, sortDir]);

  /* Reset visible count when filters change */
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [sportFilter, typeFilter, searchQuery, dateFrom, dateTo]);

  const visibleRaces = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  /* ─── Sort handler ─── */
  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("asc");
    }
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <ArrowUpDown className="ml-1 inline h-3.5 w-3.5 text-muted-foreground/50" />;
    return sortDir === "asc"
      ? <ArrowUp className="ml-1 inline h-3.5 w-3.5 text-primary" />
      : <ArrowDown className="ml-1 inline h-3.5 w-3.5 text-primary" />;
  }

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

      {/* ─── Data table ─── */}
      {!loading && !error && (
        <>
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Flag className="mb-3 h-12 w-12 text-muted-foreground/40" />
                <p className="text-muted-foreground">
                  No hay carreras que coincidan con los filtros.
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Proba cambiando los filtros o agrega una nueva carrera.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Result count */}
              <p className="text-sm text-muted-foreground">
                {filtered.length} carrera{filtered.length !== 1 ? "s" : ""} encontrada{filtered.length !== 1 ? "s" : ""}
              </p>

              {/* Table wrapper */}
              <div className="overflow-hidden rounded-xl border border-border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border bg-muted/50">
                        <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-muted-foreground">
                          <button onClick={() => handleSort("fecha")} className="inline-flex items-center hover:text-foreground">
                            Fecha <SortIcon field="fecha" />
                          </button>
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-muted-foreground">
                          <button onClick={() => handleSort("nombre")} className="inline-flex items-center hover:text-foreground">
                            Nombre <SortIcon field="nombre" />
                          </button>
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-muted-foreground">
                          <button onClick={() => handleSort("deporte")} className="inline-flex items-center hover:text-foreground">
                            Deporte <SortIcon field="deporte" />
                          </button>
                        </th>
                        <th className="hidden whitespace-nowrap px-4 py-3 text-left font-semibold text-muted-foreground md:table-cell">
                          <button onClick={() => handleSort("tipo")} className="inline-flex items-center hover:text-foreground">
                            Tipo <SortIcon field="tipo" />
                          </button>
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-left font-semibold text-muted-foreground">
                          Distancias
                        </th>
                        <th className="hidden whitespace-nowrap px-4 py-3 text-left font-semibold text-muted-foreground md:table-cell">
                          <button onClick={() => handleSort("ubicacion")} className="inline-flex items-center hover:text-foreground">
                            Ubicacion <SortIcon field="ubicacion" />
                          </button>
                        </th>
                        <th className="whitespace-nowrap px-4 py-3 text-center font-semibold text-muted-foreground">
                          Acciones
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {visibleRaces.map((carrera) => {
                        const isMobileExpanded = expandedRowId === carrera.id;
                        return (
                          <tr
                            key={carrera.id}
                            className="group transition-colors hover:bg-muted/30"
                          >
                            {/* Fecha */}
                            <td className="whitespace-nowrap px-4 py-3 font-medium">
                              {formatDate(carrera.fecha)}
                            </td>

                            {/* Nombre */}
                            <td className="px-4 py-3">
                              <div className="min-w-0">
                                <span className="font-medium">{carrera.nombre}</span>

                                {/* Mobile-only: expand toggle for hidden columns */}
                                <button
                                  type="button"
                                  onClick={() => setExpandedRowId(isMobileExpanded ? null : carrera.id)}
                                  className="ml-2 inline md:hidden"
                                >
                                  <ChevronDown
                                    className={`inline h-3.5 w-3.5 text-muted-foreground transition-transform ${
                                      isMobileExpanded ? "rotate-180" : ""
                                    }`}
                                  />
                                </button>

                                {isMobileExpanded && (
                                  <div className="mt-2 space-y-1 text-xs text-muted-foreground md:hidden">
                                    <p>
                                      <span className="font-medium text-foreground">Tipo:</span>{" "}
                                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${BADGE_COLORS[carrera.tipo]}`}>
                                        {carrera.tipo}
                                      </span>
                                    </p>
                                    <p>
                                      <span className="font-medium text-foreground">Ubicacion:</span>{" "}
                                      {carrera.ubicacion}
                                      {carrera.provincia ? `, ${carrera.provincia}` : ""}
                                    </p>
                                  </div>
                                )}
                              </div>
                            </td>

                            {/* Deporte */}
                            <td className="whitespace-nowrap px-4 py-3">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${SPORT_COLORS[carrera.deporte]}`}>
                                {carrera.deporte}
                              </span>
                            </td>

                            {/* Tipo (hidden on mobile) */}
                            <td className="hidden whitespace-nowrap px-4 py-3 md:table-cell">
                              <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${BADGE_COLORS[carrera.tipo]}`}>
                                {carrera.tipo}
                              </span>
                            </td>

                            {/* Distancias */}
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap gap-1">
                                {carrera.distancias.length > 0
                                  ? carrera.distancias.map((d, i) => (
                                      <span
                                        key={i}
                                        className="inline-block rounded-full border border-border px-2 py-0.5 text-xs font-medium text-muted-foreground"
                                      >
                                        {d.etiqueta}
                                      </span>
                                    ))
                                  : <span className="text-xs text-muted-foreground/50">-</span>
                                }
                              </div>
                            </td>

                            {/* Ubicacion (hidden on mobile) */}
                            <td className="hidden px-4 py-3 md:table-cell">
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate max-w-[200px]">
                                  {carrera.ubicacion}
                                  {carrera.provincia ? `, ${carrera.provincia}` : ""}
                                </span>
                              </div>
                            </td>

                            {/* Acciones */}
                            <td className="px-4 py-3 text-center">
                              <button
                                type="button"
                                onClick={() => setDetailRace(carrera)}
                                className="inline-flex items-center justify-center rounded-lg p-1.5 text-muted-foreground
                                           hover:bg-muted hover:text-foreground"
                                title="Ver detalles"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Show more */}
              {hasMore && (
                <div className="flex items-center justify-center pt-2">
                  <button
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    className="rounded-lg border border-border px-6 py-2 text-sm font-medium
                               text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    Mostrar mas ({filtered.length - visibleCount} restantes)
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ═══════════════════════ Detail slide-out panel ═══════════════════════ */}
      {detailRace && (
        <div className="fixed inset-0 z-50 flex justify-end">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setDetailRace(null)}
          />
          {/* Panel */}
          <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-xl">
            {/* Panel header */}
            <div className="flex items-center justify-between border-b border-border px-6 py-4">
              <h2 className="text-lg font-semibold">Detalle de carrera</h2>
              <button
                onClick={() => setDetailRace(null)}
                className="rounded-lg p-1 hover:bg-muted"
              >
                <X className="h-5 w-5 text-muted-foreground" />
              </button>
            </div>

            {/* Panel body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
              {/* Name */}
              <div>
                <h3 className="text-xl font-bold leading-tight">{detailRace.nombre}</h3>
              </div>

              {/* Date + Location */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{formatDate(detailRace.fecha)}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-4 w-4" />
                  <span>
                    {detailRace.ubicacion}
                    {detailRace.provincia ? `, ${detailRace.provincia}` : ""}
                  </span>
                </div>
              </div>

              {/* Badges */}
              <div className="flex flex-wrap gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${SPORT_COLORS[detailRace.deporte]}`}>
                  {detailRace.deporte}
                </span>
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${BADGE_COLORS[detailRace.tipo]}`}>
                  {detailRace.tipo}
                </span>
              </div>

              {/* Distances */}
              {detailRace.distancias.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Distancias
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {detailRace.distancias.map((d, i) => (
                      <span
                        key={i}
                        className="rounded-full border border-border px-3 py-1 text-sm font-medium text-muted-foreground"
                      >
                        {d.etiqueta} ({d.valor} km)
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Description */}
              {detailRace.descripcion && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Descripcion
                  </p>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {detailRace.descripcion}
                  </p>
                </div>
              )}

              {/* External URL */}
              {detailRace.url && (
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Enlace externo
                  </p>
                  <a
                    href={detailRace.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Visitar sitio web
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>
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
