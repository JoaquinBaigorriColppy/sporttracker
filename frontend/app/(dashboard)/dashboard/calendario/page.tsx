"use client";

import { useState, useMemo } from "react";
import {
  Calendar,
  Plus,
  X,
  Search,
  MapPin,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Trash2,
} from "lucide-react";

/* ─── Types ─── */

type TipoCarrera = "Calle" | "Trail" | "Cross" | "Duatlon" | "Ciclismo" | "Natacion" | "Triatlon";
type Deporte = "Running" | "Ciclismo" | "Natacion" | "Duatlon" | "Triatlon";

interface Distancia {
  valor: number;
  etiqueta: string;
}

interface Carrera {
  id: string;
  nombre: string;
  fecha: string;          // ISO date string YYYY-MM-DD
  tipo: TipoCarrera;
  deporte: Deporte;
  distancias: Distancia[];
  ubicacion: string;
  provincia: string;
  descripcion: string;
  url: string;
}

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

/* ─── Example data ─── */

const INITIAL_RACES: Carrera[] = [
  {
    id: "1",
    nombre: "Maraton de Buenos Aires",
    fecha: "2026-10-11",
    tipo: "Calle",
    deporte: "Running",
    distancias: [
      { valor: 42, etiqueta: "42K" },
      { valor: 21, etiqueta: "21K" },
    ],
    ubicacion: "Buenos Aires",
    provincia: "Buenos Aires",
    descripcion: "La maraton mas importante de Argentina con recorrido por toda la ciudad.",
    url: "https://www.maratondebuenosaires.com",
  },
  {
    id: "2",
    nombre: "Cruce de los Andes",
    fecha: "2026-12-05",
    tipo: "Trail",
    deporte: "Running",
    distancias: [
      { valor: 100, etiqueta: "100K" },
      { valor: 50, etiqueta: "50K" },
      { valor: 25, etiqueta: "25K" },
    ],
    ubicacion: "San Martin de los Andes",
    provincia: "Neuquen",
    descripcion: "Ultra trail que cruza la Cordillera de los Andes entre Argentina y Chile.",
    url: "",
  },
  {
    id: "3",
    nombre: "Duatlon de Pinamar",
    fecha: "2026-04-18",
    tipo: "Duatlon",
    deporte: "Duatlon",
    distancias: [
      { valor: 5, etiqueta: "5K Run" },
      { valor: 20, etiqueta: "20K Bike" },
      { valor: 2.5, etiqueta: "2.5K Run" },
    ],
    ubicacion: "Pinamar",
    provincia: "Buenos Aires",
    descripcion: "Duatlon sprint en la costa atlantica.",
    url: "",
  },
  {
    id: "4",
    nombre: "Aguas Abiertas Rosario",
    fecha: "2026-05-22",
    tipo: "Natacion",
    deporte: "Natacion",
    distancias: [
      { valor: 3, etiqueta: "3K" },
      { valor: 1.5, etiqueta: "1.5K" },
    ],
    ubicacion: "Rosario",
    provincia: "Santa Fe",
    descripcion: "Competencia de aguas abiertas en el rio Parana.",
    url: "",
  },
  {
    id: "5",
    nombre: "Gran Fondo Bariloche",
    fecha: "2026-11-14",
    tipo: "Ciclismo",
    deporte: "Ciclismo",
    distancias: [
      { valor: 120, etiqueta: "120K" },
      { valor: 60, etiqueta: "60K" },
    ],
    ubicacion: "San Carlos de Bariloche",
    provincia: "Rio Negro",
    descripcion: "Carrera de ciclismo de ruta con paisajes patagonicos increibles.",
    url: "https://www.granfondobariloche.com",
  },
];

/* ─── Helpers ─── */

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/* ─── Empty form state ─── */

function emptyForm(): Omit<Carrera, "id"> {
  return {
    nombre: "",
    fecha: "",
    tipo: "Calle",
    deporte: "Running",
    distancias: [],
    ubicacion: "",
    provincia: "",
    descripcion: "",
    url: "",
  };
}

/* ═══════════════════════════════════════ Page ═══════════════════════════════════════ */

export default function CalendarioPage() {
  /* ─── State: races ─── */
  const [carreras, setCarreras] = useState<Carrera[]>(INITIAL_RACES);

  /* ─── State: modal ─── */
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [distInput, setDistInput] = useState({ valor: "", etiqueta: "" });

  /* ─── State: filters ─── */
  const [sportFilter, setSportFilter] = useState<Deporte | "Todas">("Todas");
  const [typeFilter, setTypeFilter] = useState<TipoCarrera | "">("" );
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  /* ─── State: expanded card ─── */
  const [expandedId, setExpandedId] = useState<string | null>(null);

  /* ─── Filtered list ─── */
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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.nombre.trim() || !form.fecha || !form.ubicacion.trim()) return;

    const nueva: Carrera = { ...form, id: uid() };
    setCarreras((prev) => [...prev, nueva]);
    setForm(emptyForm());
    setDistInput({ valor: "", etiqueta: "" });
    setShowModal(false);
  }

  function handleCloseModal() {
    setShowModal(false);
    setForm(emptyForm());
    setDistInput({ valor: "", etiqueta: "" });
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

      {/* ─── Race cards grid ─── */}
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
                  className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
                >
                  Guardar carrera
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
