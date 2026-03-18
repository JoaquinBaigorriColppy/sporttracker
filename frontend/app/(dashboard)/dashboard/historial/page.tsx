import { History, Plus, Upload } from "lucide-react";

export default function HistorialPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Mi Historial</h1>
          <p className="mt-1 text-muted-foreground">
            Registro personal de todas tus competencias
          </p>
        </div>
        <div className="flex gap-2">
          <button
            className="flex items-center gap-2 rounded-lg border border-border px-4 py-2.5
                       text-sm font-medium hover:bg-muted"
          >
            <Upload className="h-4 w-4" />
            Importar
          </button>
          <button
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm
                       font-semibold text-white hover:bg-primary-dark"
          >
            <Plus className="h-4 w-4" />
            Agregar carrera
          </button>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <p className="text-3xl font-bold">0</p>
          <p className="text-sm text-muted-foreground">Carreras totales</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <p className="text-3xl font-bold">0 km</p>
          <p className="text-sm text-muted-foreground">Distancia total</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <p className="text-3xl font-bold">0</p>
          <p className="text-sm text-muted-foreground">Carreras este ano</p>
        </div>
      </div>

      {/* Tabla de carreras - placeholder */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <History className="mb-3 h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">
            Todavia no cargaste ninguna carrera.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Agrega una manualmente o importa desde un archivo Excel.
          </p>
        </div>
      </div>
    </div>
  );
}
