import {
  Trophy,
  Calendar,
  Timer,
  TrendingUp,
} from "lucide-react";

/**
 * Dashboard - Pagina principal
 *
 * Muestra un resumen de la actividad del usuario:
 * - Cards con estadisticas rapidas
 * - Proximas carreras
 * - Noticias de running (se integrara con el backend)
 */
export default function DashboardPage() {
  // TODO: Obtener stats del backend via API
  const stats = [
    {
      label: "Carreras totales",
      value: "0",
      icon: Trophy,
      color: "text-accent",
      bgColor: "bg-accent/10",
    },
    {
      label: "Proxima carrera",
      value: "---",
      icon: Calendar,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      label: "Mejor 10K",
      value: "--:--",
      icon: Timer,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      label: "Km este mes",
      value: "0",
      icon: TrendingUp,
      color: "text-warning",
      bgColor: "bg-warning/10",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Bienvenida */}
      <div>
        <h1 className="text-2xl font-bold">Bienvenido a SportTracker</h1>
        <p className="mt-1 text-muted-foreground">
          Tu resumen de actividad deportiva
        </p>
      </div>

      {/* Cards de estadisticas */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="rounded-xl border border-border bg-card p-5"
            >
              <div className="flex items-center gap-4">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-lg ${stat.bgColor}`}
                >
                  <Icon className={`h-5 w-5 ${stat.color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Secciones: Proximas carreras + Noticias */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Proximas carreras */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Proximas carreras</h2>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <Calendar className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              No hay carreras cargadas aun.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Anda a Calendario para agregar tu primera carrera.
            </p>
          </div>
        </div>

        {/* Noticias */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Noticias de running</h2>
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <TrendingUp className="mb-3 h-10 w-10 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">
              Las noticias se cargaran desde el backend.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Conecta el backend para ver las ultimas noticias.
            </p>
          </div>
        </div>
      </div>

      {/* Actividad reciente */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">Actividad reciente</h2>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Timer className="mb-3 h-10 w-10 text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">
            Todavia no registraste ninguna carrera.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Anda a Mi Historial para cargar tu primera competencia.
          </p>
        </div>
      </div>
    </div>
  );
}
