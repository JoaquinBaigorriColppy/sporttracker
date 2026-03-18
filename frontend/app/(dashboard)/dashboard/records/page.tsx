"use client";

import { useState } from "react";
import {
  Trophy,
  TrendingUp,
  Timer,
  MapPin,
  Calendar,
  Activity,
  Route,
  Gauge,
  Medal,
  Filter,
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface RaceRecord {
  id: string;
  distance: number;       // km
  distanceLabel: string;
  time: string;           // "HH:MM:SS"
  timeSeconds: number;
  pace: string;           // "M:SS /km"
  raceName: string;
  date: string;           // "YYYY-MM-DD"
  sport: "Running" | "Ciclismo" | "Natacion";
}

/* ------------------------------------------------------------------ */
/*  Sample data                                                        */
/* ------------------------------------------------------------------ */

const SAMPLE_RECORDS: RaceRecord[] = [
  {
    id: "1",
    distance: 5,
    distanceLabel: "5K",
    time: "0:22:34",
    timeSeconds: 22 * 60 + 34,
    pace: "4:31 /km",
    raceName: "San Silvestre Buenos Aires",
    date: "2025-12-31",
    sport: "Running",
  },
  {
    id: "2",
    distance: 5,
    distanceLabel: "5K",
    time: "0:24:10",
    timeSeconds: 24 * 60 + 10,
    pace: "4:50 /km",
    raceName: "Carrera UNICEF 5K",
    date: "2025-06-15",
    sport: "Running",
  },
  {
    id: "3",
    distance: 5,
    distanceLabel: "5K",
    time: "0:25:45",
    timeSeconds: 25 * 60 + 45,
    pace: "5:09 /km",
    raceName: "Maraton de la Ciudad - 5K",
    date: "2024-10-20",
    sport: "Running",
  },
  {
    id: "4",
    distance: 10,
    distanceLabel: "10K",
    time: "0:48:12",
    timeSeconds: 48 * 60 + 12,
    pace: "4:49 /km",
    raceName: "10K Adidas Buenos Aires",
    date: "2025-09-21",
    sport: "Running",
  },
  {
    id: "5",
    distance: 10,
    distanceLabel: "10K",
    time: "0:51:30",
    timeSeconds: 51 * 60 + 30,
    pace: "5:09 /km",
    raceName: "10K Nike Run",
    date: "2025-03-08",
    sport: "Running",
  },
  {
    id: "6",
    distance: 10,
    distanceLabel: "10K",
    time: "0:54:05",
    timeSeconds: 54 * 60 + 5,
    pace: "5:24 /km",
    raceName: "Corrida del Veterano",
    date: "2024-11-11",
    sport: "Running",
  },
  {
    id: "7",
    distance: 21.1,
    distanceLabel: "21K",
    time: "1:48:30",
    timeSeconds: 1 * 3600 + 48 * 60 + 30,
    pace: "5:09 /km",
    raceName: "Media Maraton de Buenos Aires",
    date: "2025-08-17",
    sport: "Running",
  },
  {
    id: "8",
    distance: 21.1,
    distanceLabel: "21K",
    time: "1:55:12",
    timeSeconds: 1 * 3600 + 55 * 60 + 12,
    pace: "5:28 /km",
    raceName: "Media Maraton Rosario",
    date: "2025-04-06",
    sport: "Running",
  },
];

/* ------------------------------------------------------------------ */
/*  Standard distances for PR cards                                    */
/* ------------------------------------------------------------------ */

const PR_DISTANCES = [
  { label: "5K", distance: 5, sport: "Running" as const },
  { label: "10K", distance: 10, sport: "Running" as const },
  { label: "15K", distance: 15, sport: "Running" as const },
  { label: "21K", distance: 21.1, sport: "Running" as const, subtitle: "Media Maraton" },
  { label: "42K", distance: 42.195, sport: "Running" as const, subtitle: "Maraton" },
];

const SPORT_TABS = ["Todos", "Running", "Ciclismo", "Natacion"] as const;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function getBestForDistance(records: RaceRecord[], distance: number): RaceRecord | null {
  const matching = records.filter((r) => r.distance === distance);
  if (matching.length === 0) return null;
  return matching.reduce((best, r) => (r.timeSeconds < best.timeSeconds ? r : best));
}

function getAllForDistance(records: RaceRecord[], distance: number): RaceRecord[] {
  return records
    .filter((r) => r.distance === distance)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}

function getUniqueDistanceBests(records: RaceRecord[]): RaceRecord[] {
  const map = new Map<number, RaceRecord>();
  for (const r of records) {
    const existing = map.get(r.distance);
    if (!existing || r.timeSeconds < existing.timeSeconds) {
      map.set(r.distance, r);
    }
  }
  return Array.from(map.values()).sort((a, b) => a.distance - b.distance);
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("es-AR", { day: "2-digit", month: "short", year: "numeric" });
}

function totalDistance(records: RaceRecord[]): number {
  return records.reduce((sum, r) => sum + r.distance, 0);
}

function averagePace(records: RaceRecord[]): string {
  if (records.length === 0) return "--";
  const totalSec = records.reduce((s, r) => s + r.timeSeconds, 0);
  const totalDist = totalDistance(records);
  if (totalDist === 0) return "--";
  const paceSeconds = totalSec / totalDist;
  const min = Math.floor(paceSeconds / 60);
  const sec = Math.round(paceSeconds % 60);
  return `${min}:${sec.toString().padStart(2, "0")} /km`;
}

function mostRacedDistance(records: RaceRecord[]): string {
  if (records.length === 0) return "--";
  const counts = new Map<string, number>();
  for (const r of records) {
    counts.set(r.distanceLabel, (counts.get(r.distanceLabel) ?? 0) + 1);
  }
  let best = "";
  let max = 0;
  for (const [label, count] of counts) {
    if (count > max) {
      max = count;
      best = label;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function RecordsPage() {
  const [records] = useState<RaceRecord[]>(SAMPLE_RECORDS);
  const [activeSport, setActiveSport] = useState<string>("Todos");

  const filtered =
    activeSport === "Todos"
      ? records
      : records.filter((r) => r.sport === activeSport);

  const distancesWithProgression = PR_DISTANCES.filter(
    (d) => getAllForDistance(filtered, d.distance).length >= 2,
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold">Records personales</h1>
        <p className="mt-1 text-muted-foreground">
          Tus mejores marcas por distancia y deporte. Se calculan
          automaticamente a partir de tu historial.
        </p>
      </div>

      {/* Sport filter tabs */}
      <div className="flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <div className="flex gap-1 rounded-lg border border-border bg-muted p-1">
          {SPORT_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveSport(tab)}
              className={`rounded-md px-4 py-1.5 text-sm font-medium transition-colors ${
                activeSport === tab
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Stats summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <Activity className="mx-auto mb-2 h-5 w-5 text-primary" />
          <p className="text-3xl font-bold">{filtered.length}</p>
          <p className="text-sm text-muted-foreground">Carreras totales</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <Route className="mx-auto mb-2 h-5 w-5 text-accent" />
          <p className="text-3xl font-bold">{totalDistance(filtered).toFixed(1)} km</p>
          <p className="text-sm text-muted-foreground">Distancia total</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <Gauge className="mx-auto mb-2 h-5 w-5 text-success" />
          <p className="text-3xl font-bold">{averagePace(filtered)}</p>
          <p className="text-sm text-muted-foreground">Ritmo promedio</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <Medal className="mx-auto mb-2 h-5 w-5 text-warning" />
          <p className="text-3xl font-bold">{mostRacedDistance(filtered)}</p>
          <p className="text-sm text-muted-foreground">Distancia mas corrida</p>
        </div>
      </div>

      {/* PR cards grid */}
      <div>
        <h2 className="mb-4 text-lg font-semibold">Mejores marcas</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PR_DISTANCES.map((d) => {
            const best = getBestForDistance(filtered, d.distance);
            return (
              <div
                key={d.label}
                className={`rounded-xl border bg-card p-5 transition-shadow hover:shadow-md ${
                  best ? "border-accent/40" : "border-border"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                        best ? "bg-accent/10" : "bg-muted"
                      }`}
                    >
                      <Trophy
                        className={`h-5 w-5 ${
                          best ? "text-accent" : "text-muted-foreground/40"
                        }`}
                      />
                    </div>
                    <div>
                      <p className="text-lg font-bold">{d.label}</p>
                      {d.subtitle && (
                        <p className="text-xs text-muted-foreground">{d.subtitle}</p>
                      )}
                    </div>
                  </div>
                  {best && (
                    <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-medium text-success">
                      PR
                    </span>
                  )}
                </div>

                <div className="mt-4 border-t border-border pt-4">
                  {best ? (
                    <>
                      <div className="flex items-baseline gap-3">
                        <p className="text-2xl font-bold">{best.time}</p>
                        <span className="text-sm text-muted-foreground">{best.pace}</span>
                      </div>
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3" />
                          <span>{best.raceName}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <Calendar className="h-3 w-3" />
                          <span>{formatDate(best.date)}</span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-2xl font-bold text-muted-foreground/50">
                        --:--:--
                      </p>
                      <p className="text-xs text-muted-foreground">Sin registro</p>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Progression section */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Progresion</h2>
        </div>

        {distancesWithProgression.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <p className="text-muted-foreground">
              Con al menos 2 carreras de la misma distancia, aca vas a ver tu
              progresion de tiempos.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {distancesWithProgression.map((d) => {
              const all = getAllForDistance(filtered, d.distance);
              const maxTime = Math.max(...all.map((r) => r.timeSeconds));
              const minTime = Math.min(...all.map((r) => r.timeSeconds));
              const best = all.reduce((b, r) =>
                r.timeSeconds < b.timeSeconds ? r : b,
              );

              return (
                <div key={d.label}>
                  <h3 className="mb-3 text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {d.label} {d.subtitle ? `- ${d.subtitle}` : ""}
                  </h3>
                  <div className="space-y-2">
                    {all.map((r) => {
                      // Bar width: worst = 100%, best = 50%, scale between
                      const range = maxTime - minTime || 1;
                      const pct = 100 - ((r.timeSeconds - minTime) / range) * 50;
                      const isBest = r.id === best.id;

                      return (
                        <div key={r.id} className="flex items-center gap-3">
                          <span className="w-24 shrink-0 text-xs text-muted-foreground">
                            {formatDate(r.date)}
                          </span>
                          <div className="flex-1">
                            <div className="relative h-7 w-full rounded-md bg-muted overflow-hidden">
                              <div
                                className={`absolute inset-y-0 left-0 rounded-md transition-all ${
                                  isBest
                                    ? "bg-gradient-to-r from-accent to-accent-dark"
                                    : "bg-primary/30"
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                              <div className="absolute inset-0 flex items-center px-3">
                                <span
                                  className={`text-xs font-semibold ${
                                    isBest ? "text-white" : "text-foreground"
                                  }`}
                                >
                                  {r.time}
                                </span>
                              </div>
                            </div>
                          </div>
                          <span className="w-20 shrink-0 text-right text-xs text-muted-foreground">
                            {r.pace}
                          </span>
                          {isBest && (
                            <Trophy className="h-4 w-4 shrink-0 text-accent" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Historical records table */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Timer className="h-5 w-5 text-primary" />
          <h2 className="text-lg font-semibold">Mejores tiempos historicos</h2>
        </div>

        {filtered.length === 0 ? (
          <p className="py-8 text-center text-muted-foreground">
            No hay registros para el deporte seleccionado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <th className="pb-3 pr-4">Distancia</th>
                  <th className="pb-3 pr-4">Mejor Tiempo</th>
                  <th className="pb-3 pr-4">Ritmo</th>
                  <th className="pb-3 pr-4">Carrera</th>
                  <th className="pb-3">Fecha</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {getUniqueDistanceBests(filtered).map((r) => (
                  <tr key={r.id} className="hover:bg-muted/50">
                    <td className="py-3 pr-4 font-semibold">{r.distanceLabel}</td>
                    <td className="py-3 pr-4 font-mono font-medium">{r.time}</td>
                    <td className="py-3 pr-4 text-muted-foreground">{r.pace}</td>
                    <td className="py-3 pr-4">{r.raceName}</td>
                    <td className="py-3 text-muted-foreground">{formatDate(r.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
