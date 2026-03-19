"use client";

import { useState, useEffect, useCallback } from "react";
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
  Loader2,
} from "lucide-react";
import { api } from "../../../../lib/api";
import type { PersonalRecord, StatsSummary, RaceHistoryItem } from "../../../../lib/api";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface RaceRecord {
  id: string;
  distance: number;
  distanceLabel: string;
  time: string;
  timeSeconds: number;
  pace: string;
  paceSeconds: number;
  raceName: string;
  date: string;
  sport: string;
}

/* ------------------------------------------------------------------ */
/*  Standard distances for PR cards                                    */
/* ------------------------------------------------------------------ */

const PR_DISTANCES = [
  { label: "5K", distance: 5, subtitle: undefined as string | undefined },
  { label: "10K", distance: 10, subtitle: undefined as string | undefined },
  { label: "15K", distance: 15, subtitle: undefined as string | undefined },
  { label: "21K", distance: 21.1, subtitle: "Media Maraton" },
  { label: "42K", distance: 42.195, subtitle: "Maraton" },
];

const SPORT_TABS = ["Todos", "Running", "Ciclismo", "Natacion"] as const;

/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */

function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

function formatPace(paceSeconds: number): string {
  const m = Math.floor(paceSeconds / 60);
  const s = Math.round(paceSeconds % 60);
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

function distanceLabel(distance: number): string {
  const match = PR_DISTANCES.find((d) => d.distance === distance);
  if (match) return match.label;
  return `${distance}K`;
}

function mapPersonalRecordToRaceRecord(pr: PersonalRecord, index: number): RaceRecord {
  return {
    id: `pr-${pr.distance}-${index}`,
    distance: pr.distance,
    distanceLabel: distanceLabel(pr.distance),
    time: formatTime(pr.bestTimeSeconds),
    timeSeconds: pr.bestTimeSeconds,
    pace: formatPace(pr.bestPaceSeconds),
    paceSeconds: pr.bestPaceSeconds,
    raceName: pr.raceName,
    date: pr.raceDate,
    sport: pr.sport,
  };
}

function mapHistoryToRaceRecord(item: RaceHistoryItem): RaceRecord {
  return {
    id: item.id,
    distance: item.distance,
    distanceLabel: distanceLabel(item.distance),
    time: formatTime(item.timeSeconds),
    timeSeconds: item.timeSeconds,
    pace: item.paceSeconds ? formatPace(item.paceSeconds) : "--",
    paceSeconds: item.paceSeconds ?? 0,
    raceName: item.raceName,
    date: item.raceDate,
    sport: item.sport,
  };
}

function getBestForDistance(records: RaceRecord[], distance: number): RaceRecord | null {
  const matching = records.filter((r) => r.distance === distance);
  if (matching.length === 0) return null;
  return matching.reduce((best, r) => (r.timeSeconds < best.timeSeconds ? r : best));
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

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function RecordsPage() {
  const [records, setRecords] = useState<RaceRecord[]>([]);
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [progressionData, setProgressionData] = useState<Map<number, RaceRecord[]>>(new Map());
  const [activeSport, setActiveSport] = useState<string>("Todos");
  const [loading, setLoading] = useState(true);

  // Fetch records and stats on mount and when sport filter changes
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const sportFilter = activeSport === "Todos" ? undefined : activeSport;

      const [recordsData, summaryData] = await Promise.all([
        api.getRecords(sportFilter),
        api.getStatsSummary(),
      ]);

      const mappedRecords = recordsData.map((pr, i) => mapPersonalRecordToRaceRecord(pr, i));
      setRecords(mappedRecords);
      setStats(summaryData);

      // Fetch progression data for distances that have records
      const uniqueDistances = [...new Set(recordsData.map((r) => r.distance))];
      const progressionMap = new Map<number, RaceRecord[]>();

      const progressionResults = await Promise.all(
        uniqueDistances.map(async (distance) => {
          try {
            const history = await api.getProgression(distance, sportFilter);
            return { distance, history };
          } catch {
            return { distance, history: [] as RaceHistoryItem[] };
          }
        })
      );

      for (const { distance, history } of progressionResults) {
        if (history.length >= 2) {
          const sorted = history
            .map(mapHistoryToRaceRecord)
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
          progressionMap.set(distance, sorted);
        }
      }

      setProgressionData(progressionMap);
    } catch (err) {
      console.error("Error fetching records:", err);
    } finally {
      setLoading(false);
    }
  }, [activeSport]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filtered = records;

  const distancesWithProgression = PR_DISTANCES.filter(
    (d) => (progressionData.get(d.distance)?.length ?? 0) >= 2,
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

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
          <p className="text-3xl font-bold">{stats?.totalRaces ?? 0}</p>
          <p className="text-sm text-muted-foreground">Carreras totales</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <Route className="mx-auto mb-2 h-5 w-5 text-accent" />
          <p className="text-3xl font-bold">{(stats?.totalDistance ?? 0).toFixed(1)} km</p>
          <p className="text-sm text-muted-foreground">Distancia total</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <Gauge className="mx-auto mb-2 h-5 w-5 text-success" />
          <p className="text-3xl font-bold">{stats?.kmThisMonth ?? 0} km</p>
          <p className="text-sm text-muted-foreground">Km este mes</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 text-center">
          <Medal className="mx-auto mb-2 h-5 w-5 text-warning" />
          <p className="text-3xl font-bold">{filtered.length}</p>
          <p className="text-sm text-muted-foreground">Records registrados</p>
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
              const all = progressionData.get(d.distance) ?? [];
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
