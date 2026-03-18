"use client";

import { useState, useMemo } from "react";
import {
  History,
  Plus,
  Upload,
  X,
  Trophy,
  MapPin,
  CalendarDays,
  ArrowUpDown,
  FileSpreadsheet,
  ChevronDown,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface Race {
  id: string;
  nombre: string;
  fecha: string; // YYYY-MM-DD
  deporte: string;
  tipo: string;
  distancia: number;
  unidad: "km" | "mi";
  tiempoHoras: number;
  tiempoMinutos: number;
  tiempoSegundos: number;
  posicionGeneral?: number;
  posicionCategoria?: number;
  totalParticipantes?: number;
  notas?: string;
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

const DEPORTES = ["Running", "Ciclismo", "Natacion", "Duatlon", "Triatlon"];
const TIPOS = ["Calle", "Trail", "Cross", "Montaña", "Pista", "Otro"];

function uid() {
  return Math.random().toString(36).slice(2, 10);
}

function formatTime(h: number, m: number, s: number) {
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${pad(m)}:${pad(s)}`;
}

/** Returns pace as "X:XX min/km" */
function calcPace(h: number, m: number, s: number, dist: number, unidad: "km" | "mi") {
  if (dist <= 0) return "—";
  const distKm = unidad === "mi" ? dist * 1.60934 : dist;
  const totalMin = h * 60 + m + s / 60;
  const pace = totalMin / distKm;
  const paceMin = Math.floor(pace);
  const paceSec = Math.round((pace - paceMin) * 60);
  return `${paceMin}:${String(paceSec).padStart(2, "0")} min/km`;
}

function distKm(dist: number, unidad: "km" | "mi") {
  return unidad === "mi" ? dist * 1.60934 : dist;
}

/* ------------------------------------------------------------------ */
/*  Sample data                                                        */
/* ------------------------------------------------------------------ */

const SAMPLE_RACES: Race[] = [
  {
    id: uid(),
    nombre: "Maraton de Buenos Aires",
    fecha: "2025-10-12",
    deporte: "Running",
    tipo: "Calle",
    distancia: 42.195,
    unidad: "km",
    tiempoHoras: 3,
    tiempoMinutos: 45,
    tiempoSegundos: 22,
    posicionGeneral: 1520,
    posicionCategoria: 230,
    totalParticipantes: 12000,
    notas: "Primera maraton completa. Dia perfecto.",
  },
  {
    id: uid(),
    nombre: "Trail de las Sierras",
    fecha: "2025-06-15",
    deporte: "Running",
    tipo: "Trail",
    distancia: 21,
    unidad: "km",
    tiempoHoras: 2,
    tiempoMinutos: 18,
    tiempoSegundos: 5,
    posicionGeneral: 85,
    posicionCategoria: 12,
    totalParticipantes: 400,
  },
  {
    id: uid(),
    nombre: "Duatlon Sprint Rosario",
    fecha: "2026-02-22",
    deporte: "Duatlon",
    tipo: "Calle",
    distancia: 25,
    unidad: "km",
    tiempoHoras: 1,
    tiempoMinutos: 12,
    tiempoSegundos: 40,
    posicionGeneral: 45,
    totalParticipantes: 200,
  },
  {
    id: uid(),
    nombre: "10K Nocturna Cordoba",
    fecha: "2026-03-01",
    deporte: "Running",
    tipo: "Calle",
    distancia: 10,
    unidad: "km",
    tiempoHoras: 0,
    tiempoMinutos: 46,
    tiempoSegundos: 15,
    posicionGeneral: 310,
    posicionCategoria: 52,
    totalParticipantes: 3000,
  },
];

/* ------------------------------------------------------------------ */
/*  Simulated import preview rows                                      */
/* ------------------------------------------------------------------ */

const SIMULATED_IMPORT: Omit<Race, "id">[] = [
  {
    nombre: "Media Maraton San Isidro",
    fecha: "2025-09-08",
    deporte: "Running",
    tipo: "Calle",
    distancia: 21.097,
    unidad: "km",
    tiempoHoras: 1,
    tiempoMinutos: 52,
    tiempoSegundos: 10,
    posicionGeneral: 420,
    totalParticipantes: 5000,
  },
  {
    nombre: "Cross Country Pilar",
    fecha: "2025-07-20",
    deporte: "Running",
    tipo: "Cross",
    distancia: 8,
    unidad: "km",
    tiempoHoras: 0,
    tiempoMinutos: 38,
    tiempoSegundos: 55,
    posicionGeneral: 62,
    totalParticipantes: 250,
  },
];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function HistorialPage() {
  const [races, setRaces] = useState<Race[]>(SAMPLE_RACES);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [sportFilter, setSportFilter] = useState<string>("Todos");
  const [sortAsc, setSortAsc] = useState(false); // false = newest first

  /* ---------- Form state ---------- */
  const emptyForm = {
    nombre: "",
    fecha: "",
    deporte: DEPORTES[0],
    tipo: TIPOS[0],
    distancia: "",
    unidad: "km" as "km" | "mi",
    tiempoHoras: "",
    tiempoMinutos: "",
    tiempoSegundos: "",
    posicionGeneral: "",
    posicionCategoria: "",
    totalParticipantes: "",
    notas: "",
  };
  const [form, setForm] = useState(emptyForm);

  /* ---------- Import state ---------- */
  const [importPreview, setImportPreview] = useState<Omit<Race, "id">[] | null>(null);
  const [dragOver, setDragOver] = useState(false);

  /* ---------- Derived ---------- */
  const currentYear = new Date().getFullYear();

  const filtered = useMemo(() => {
    let list = sportFilter === "Todos" ? races : races.filter((r) => r.deporte === sportFilter);
    list = [...list].sort((a, b) => {
      const cmp = a.fecha.localeCompare(b.fecha);
      return sortAsc ? cmp : -cmp;
    });
    return list;
  }, [races, sportFilter, sortAsc]);

  const totalRaces = races.length;
  const totalDistanceKm = races.reduce((sum, r) => sum + distKm(r.distancia, r.unidad), 0);
  const racesThisYear = races.filter((r) => r.fecha.startsWith(String(currentYear))).length;

  /* ---------- Handlers ---------- */

  function handleAddRace(e: React.FormEvent) {
    e.preventDefault();
    const newRace: Race = {
      id: uid(),
      nombre: form.nombre,
      fecha: form.fecha,
      deporte: form.deporte,
      tipo: form.tipo,
      distancia: Number(form.distancia),
      unidad: form.unidad,
      tiempoHoras: Number(form.tiempoHoras) || 0,
      tiempoMinutos: Number(form.tiempoMinutos) || 0,
      tiempoSegundos: Number(form.tiempoSegundos) || 0,
      posicionGeneral: form.posicionGeneral ? Number(form.posicionGeneral) : undefined,
      posicionCategoria: form.posicionCategoria ? Number(form.posicionCategoria) : undefined,
      totalParticipantes: form.totalParticipantes ? Number(form.totalParticipantes) : undefined,
      notas: form.notas || undefined,
    };
    setRaces((prev) => [newRace, ...prev]);
    setForm(emptyForm);
    setShowAddModal(false);
  }

  function handleFileDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    // Simulated: show preview regardless of actual file
    setImportPreview(SIMULATED_IMPORT);
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    if (e.target.files && e.target.files.length > 0) {
      // Simulated: show preview regardless of actual file
      setImportPreview(SIMULATED_IMPORT);
    }
  }

  function confirmImport() {
    if (!importPreview) return;
    const imported = importPreview.map((r) => ({ ...r, id: uid() }));
    setRaces((prev) => [...imported, ...prev]);
    setImportPreview(null);
    setShowImportModal(false);
  }

  /* ---------- Render ---------- */
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mi Historial</h1>
          <p className="mt-1 text-muted-foreground">
            Registro personal de todas tus competencias
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowImportModal(true)}
            className="flex items-center gap-2 rounded-lg border border-border px-4 py-2.5
                       text-sm font-medium hover:bg-muted"
          >
            <Upload className="h-4 w-4" />
            Importar
          </button>
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm
                       font-semibold text-white hover:bg-primary-dark"
          >
            <Plus className="h-4 w-4" />
            Agregar carrera
          </button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent/10">
              <Trophy className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalRaces}</p>
              <p className="text-sm text-muted-foreground">Carreras totales</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10">
              <MapPin className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{totalDistanceKm.toFixed(1)} km</p>
              <p className="text-sm text-muted-foreground">Distancia total</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-success/10">
              <CalendarDays className="h-5 w-5 text-success" />
            </div>
            <div>
              <p className="text-2xl font-bold">{racesThisYear}</p>
              <p className="text-sm text-muted-foreground">Carreras este año</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <select
            value={sportFilter}
            onChange={(e) => setSportFilter(e.target.value)}
            className="appearance-none rounded-lg border border-border bg-card py-2 pl-3 pr-9 text-sm
                       focus:border-primary focus:outline-none"
          >
            <option value="Todos">Todos los deportes</option>
            {DEPORTES.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        </div>
        <button
          onClick={() => setSortAsc((prev) => !prev)}
          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted"
        >
          <ArrowUpDown className="h-4 w-4" />
          {sortAsc ? "Mas antiguas primero" : "Mas recientes primero"}
        </button>
      </div>

      {/* Race table */}
      <div className="rounded-xl border border-border bg-card">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <History className="mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="text-muted-foreground">
              Todavia no cargaste ninguna carrera.
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Agrega una manualmente o importa desde un archivo Excel.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                  <th className="px-4 py-3 font-medium">Fecha</th>
                  <th className="px-4 py-3 font-medium">Nombre</th>
                  <th className="px-4 py-3 font-medium">Deporte</th>
                  <th className="px-4 py-3 font-medium">Distancia</th>
                  <th className="px-4 py-3 font-medium">Tiempo</th>
                  <th className="px-4 py-3 font-medium">Ritmo</th>
                  <th className="px-4 py-3 font-medium">Posicion</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr
                    key={r.id}
                    className="border-b border-border last:border-b-0 hover:bg-muted/50"
                  >
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {new Date(r.fecha + "T00:00:00").toLocaleDateString("es-AR", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3 font-medium">{r.nombre}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {r.deporte}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {r.distancia} {r.unidad}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {formatTime(r.tiempoHoras, r.tiempoMinutos, r.tiempoSegundos)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                      {calcPace(r.tiempoHoras, r.tiempoMinutos, r.tiempoSegundos, r.distancia, r.unidad)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      {r.posicionGeneral
                        ? `${r.posicionGeneral}${r.totalParticipantes ? ` / ${r.totalParticipantes}` : ""}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ============================================================ */}
      {/*  MODAL: Agregar carrera                                       */}
      {/* ============================================================ */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute right-4 top-4 rounded-lg p-1 hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="mb-5 text-lg font-semibold">Agregar carrera</h2>

            <form onSubmit={handleAddRace} className="space-y-4">
              {/* Nombre */}
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Nombre de la carrera <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:border-primary focus:outline-none"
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
                  onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:border-primary focus:outline-none"
                />
              </div>

              {/* Deporte + Tipo */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Deporte</label>
                  <select
                    value={form.deporte}
                    onChange={(e) => setForm({ ...form, deporte: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:border-primary focus:outline-none"
                  >
                    {DEPORTES.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Tipo</label>
                  <select
                    value={form.tipo}
                    onChange={(e) => setForm({ ...form, tipo: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:border-primary focus:outline-none"
                  >
                    {TIPOS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Distancia + Unidad */}
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Distancia <span className="text-danger">*</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    required
                    min="0"
                    step="0.001"
                    value={form.distancia}
                    onChange={(e) => setForm({ ...form, distancia: e.target.value })}
                    className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:border-primary focus:outline-none"
                    placeholder="Ej: 42.195"
                  />
                  <select
                    value={form.unidad}
                    onChange={(e) => setForm({ ...form, unidad: e.target.value as "km" | "mi" })}
                    className="w-20 rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:border-primary focus:outline-none"
                  >
                    <option value="km">km</option>
                    <option value="mi">mi</option>
                  </select>
                </div>
              </div>

              {/* Tiempo */}
              <div>
                <label className="mb-1 block text-sm font-medium">Tiempo</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    value={form.tiempoHoras}
                    onChange={(e) => setForm({ ...form, tiempoHoras: e.target.value })}
                    className="w-20 rounded-lg border border-border bg-background px-3 py-2 text-sm text-center
                               focus:border-primary focus:outline-none"
                    placeholder="HH"
                  />
                  <span className="text-muted-foreground">:</span>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={form.tiempoMinutos}
                    onChange={(e) => setForm({ ...form, tiempoMinutos: e.target.value })}
                    className="w-20 rounded-lg border border-border bg-background px-3 py-2 text-sm text-center
                               focus:border-primary focus:outline-none"
                    placeholder="MM"
                  />
                  <span className="text-muted-foreground">:</span>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={form.tiempoSegundos}
                    onChange={(e) => setForm({ ...form, tiempoSegundos: e.target.value })}
                    className="w-20 rounded-lg border border-border bg-background px-3 py-2 text-sm text-center
                               focus:border-primary focus:outline-none"
                    placeholder="SS"
                  />
                </div>
              </div>

              {/* Posiciones */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">Pos. general</label>
                  <input
                    type="number"
                    min="1"
                    value={form.posicionGeneral}
                    onChange={(e) => setForm({ ...form, posicionGeneral: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:border-primary focus:outline-none"
                    placeholder="—"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Pos. categoria</label>
                  <input
                    type="number"
                    min="1"
                    value={form.posicionCategoria}
                    onChange={(e) => setForm({ ...form, posicionCategoria: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:border-primary focus:outline-none"
                    placeholder="—"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">Participantes</label>
                  <input
                    type="number"
                    min="1"
                    value={form.totalParticipantes}
                    onChange={(e) => setForm({ ...form, totalParticipantes: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                               focus:border-primary focus:outline-none"
                    placeholder="—"
                  />
                </div>
              </div>

              {/* Notas */}
              <div>
                <label className="mb-1 block text-sm font-medium">Notas</label>
                <textarea
                  rows={3}
                  value={form.notas}
                  onChange={(e) => setForm({ ...form, notas: e.target.value })}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm
                             focus:border-primary focus:outline-none"
                  placeholder="Comentarios sobre la carrera..."
                />
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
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

      {/* ============================================================ */}
      {/*  MODAL: Importar desde Excel                                  */}
      {/* ============================================================ */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-xl">
            <button
              onClick={() => {
                setShowImportModal(false);
                setImportPreview(null);
              }}
              className="absolute right-4 top-4 rounded-lg p-1 hover:bg-muted"
            >
              <X className="h-5 w-5" />
            </button>

            <h2 className="mb-5 text-lg font-semibold">Importar desde Excel</h2>

            {/* Instructions */}
            <div className="mb-4 rounded-lg border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
              <p className="mb-2 font-medium text-foreground">Formato esperado del archivo:</p>
              <p className="mb-1">
                El archivo Excel debe tener las siguientes columnas en la primera fila:
              </p>
              <p className="font-mono text-xs">
                Nombre | Fecha | Deporte | Tipo | Distancia | Unidad | Horas | Minutos | Segundos | Pos. General | Pos. Categoria | Participantes
              </p>
              <p className="mt-2">
                Formatos aceptados: <strong>.xlsx</strong>, <strong>.xls</strong>
              </p>
            </div>

            {/* Drop zone */}
            {!importPreview && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleFileDrop}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed
                           p-10 text-center transition-colors
                           ${dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}`}
              >
                <FileSpreadsheet className="mb-3 h-10 w-10 text-muted-foreground/60" />
                <p className="font-medium">Arrastra tu archivo Excel aqui</p>
                <p className="mt-1 text-sm text-muted-foreground">o hace click para seleccionar</p>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  style={{ position: "relative", marginTop: "12px", width: "auto" }}
                />
              </div>
            )}

            {/* Preview table */}
            {importPreview && (
              <div className="space-y-4">
                <p className="text-sm font-medium">
                  Vista previa — {importPreview.length} carrera{importPreview.length !== 1 && "s"} encontrada{importPreview.length !== 1 && "s"}
                </p>
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                        <th className="px-3 py-2 font-medium">Nombre</th>
                        <th className="px-3 py-2 font-medium">Fecha</th>
                        <th className="px-3 py-2 font-medium">Deporte</th>
                        <th className="px-3 py-2 font-medium">Distancia</th>
                        <th className="px-3 py-2 font-medium">Tiempo</th>
                      </tr>
                    </thead>
                    <tbody>
                      {importPreview.map((r, i) => (
                        <tr key={i} className="border-b border-border last:border-b-0">
                          <td className="px-3 py-2 font-medium">{r.nombre}</td>
                          <td className="px-3 py-2 text-muted-foreground">{r.fecha}</td>
                          <td className="px-3 py-2">{r.deporte}</td>
                          <td className="px-3 py-2">{r.distancia} {r.unidad}</td>
                          <td className="px-3 py-2">
                            {formatTime(r.tiempoHoras, r.tiempoMinutos, r.tiempoSegundos)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setImportPreview(null)}
                    className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-muted"
                  >
                    Cancelar
                  </button>
                  <button
                    onClick={confirmImport}
                    className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
                  >
                    Importar {importPreview.length} carrera{importPreview.length !== 1 && "s"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
