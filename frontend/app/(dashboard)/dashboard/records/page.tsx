import { Trophy, TrendingUp } from "lucide-react";

export default function RecordsPage() {
  // Distancias comunes para mostrar records
  const distances = [
    { label: "5K", distance: 5, sport: "Running" },
    { label: "10K", distance: 10, sport: "Running" },
    { label: "15K", distance: 15, sport: "Running" },
    { label: "21K", distance: 21.1, sport: "Running" },
    { label: "42K", distance: 42.195, sport: "Running" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Records personales</h1>
        <p className="mt-1 text-muted-foreground">
          Tus mejores marcas por distancia y deporte. Se calculan
          automaticamente a partir de tu historial.
        </p>
      </div>

      {/* Grid de records por distancia */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {distances.map((d) => (
          <div
            key={d.label}
            className="rounded-xl border border-border bg-card p-5"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent/10">
                  <Trophy className="h-5 w-5 text-accent" />
                </div>
                <div>
                  <p className="text-lg font-bold">{d.label}</p>
                  <p className="text-xs text-muted-foreground">{d.sport}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 border-t border-border pt-4">
              <p className="text-2xl font-bold text-muted-foreground/50">
                --:--:--
              </p>
              <p className="text-xs text-muted-foreground">
                Sin registro todavia
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Progresion - placeholder */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Progresion</h2>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <p className="text-muted-foreground">
            Con al menos 2 carreras de la misma distancia, aca vas a ver
            tu progresion de tiempos.
          </p>
        </div>
      </div>
    </div>
  );
}
