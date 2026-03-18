import { Calendar, Plus } from "lucide-react";

export default function CalendarioPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Calendario de carreras</h1>
          <p className="mt-1 text-muted-foreground">
            Explora y agrega competencias
          </p>
        </div>
        <button
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm
                     font-semibold text-white hover:bg-primary-dark"
        >
          <Plus className="h-4 w-4" />
          Agregar carrera
        </button>
      </div>

      {/* Filtros - se implementaran con el backend */}
      <div className="flex flex-wrap gap-2">
        {["Todas", "Running", "Ciclismo", "Natacion", "Duatlon", "Triatlon"].map(
          (sport) => (
            <button
              key={sport}
              className="rounded-full border border-border px-4 py-1.5 text-sm
                         hover:bg-muted first:bg-primary first:text-white first:border-primary"
            >
              {sport}
            </button>
          )
        )}
      </div>

      {/* Lista de carreras - placeholder */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Calendar className="mb-3 h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">
            No hay carreras en el calendario.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Agrega una manualmente o conecta el scraper para importar desde
            clubdecorredores.com.ar
          </p>
        </div>
      </div>
    </div>
  );
}
