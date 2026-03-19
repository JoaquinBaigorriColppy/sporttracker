"use client";

import { useState, useEffect } from "react";
import {
  Flag,
  Timer,
  Footprints,
} from "lucide-react";
import { ExternalLink, Newspaper, RefreshCw, CalendarCheck } from "lucide-react";
import { api, StatsSummary, PersonalRecord, RaceCalendarItem, NewsArticle } from "../../../lib/api";

/**
 * Dashboard - Pagina principal
 *
 * Muestra un resumen de la actividad del usuario:
 * - Cards con estadisticas rapidas
 * - Proximas carreras
 * - Noticias de running (se integrara con el backend)
 */
export default function DashboardPage() {
  const [summary, setSummary] = useState<StatsSummary | null>(null);
  const [records, setRecords] = useState<PersonalRecord[]>([]);
  const [upcomingRaces, setUpcomingRaces] = useState<RaceCalendarItem[]>([]);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [summaryData, recordsData, calendarData, newsData] = await Promise.all([
          api.getStatsSummary().catch(() => null),
          api.getRecords().catch(() => []),
          api.getCalendar({ dateFrom: new Date().toISOString().split("T")[0] }).catch(() => []),
          api.getNews({ limit: 5 }).catch(() => ({ articles: [], total: 0 })),
        ]);

        if (summaryData) setSummary(summaryData);
        setRecords(recordsData);
        if (newsData) setNews(newsData.articles);

        // Sort by date ascending and take the next 3
        const sorted = (calendarData || [])
          .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime())
          .slice(0, 3);
        setUpcomingRaces(sorted);
      } catch {
        // Errors already handled per-call
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  // Find best 10K from records
  const best10K = records.find((r) => r.distance === 10 && r.distanceUnit === "km");
  const best10KDisplay = best10K
    ? formatTime(best10K.bestTimeSeconds)
    : "--:--";

  // Find next upcoming race name
  const nextRace = upcomingRaces.length > 0 ? upcomingRaces[0].name : "---";

  const stats = [
    {
      label: "Carreras totales",
      value: loading ? "..." : String(summary?.totalRaces ?? 0),
      icon: Flag,
      color: "text-accent",
      bgColor: "bg-accent/10",
    },
    {
      label: "Proxima carrera",
      value: loading ? "..." : nextRace,
      icon: CalendarCheck,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      label: "Mejor 10K",
      value: loading ? "..." : best10KDisplay,
      icon: Timer,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      label: "Km este mes",
      value: loading ? "..." : String(summary?.kmThisMonth ?? 0),
      icon: Footprints,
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
                <div className="min-w-0 flex-1">
                  <p className="truncate text-2xl font-bold">{stat.value}</p>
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
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
          ) : upcomingRaces.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Flag className="mb-3 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                No hay carreras cargadas aun.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Anda a Calendario para agregar tu primera carrera.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {upcomingRaces.map((race) => (
                <div
                  key={race.id}
                  className="flex items-center gap-3 rounded-lg border border-border p-3"
                >
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                    <Flag className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{race.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(race.eventDate).toLocaleDateString("es-AR", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                      {race.location ? ` - ${race.location}` : ""}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Noticias */}
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Noticias de running</h2>
            <button
              onClick={async () => {
                setNewsLoading(true);
                try {
                  await api.refreshNews();
                  const data = await api.getNews({ limit: 5 });
                  setNews(data.articles);
                } catch { /* ignore */ }
                setNewsLoading(false);
              }}
              disabled={newsLoading}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted disabled:opacity-50"
              title="Actualizar noticias"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${newsLoading ? "animate-spin" : ""}`} />
              {newsLoading ? "Cargando..." : "Actualizar"}
            </button>
          </div>
          {news.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Newspaper className="mb-3 h-10 w-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground">
                No hay noticias todavia.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Hace click en &quot;Actualizar&quot; para obtener las ultimas noticias.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {news.map((article) => (
                <a
                  key={article.id}
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
                >
                  {article.imageUrl && (
                    <img
                      src={article.imageUrl}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-lg object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-tight line-clamp-2">
                      {article.title}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{article.source}</span>
                      <span>·</span>
                      <span>
                        {new Date(article.publishedAt).toLocaleDateString("es-AR", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                      <ExternalLink className="ml-auto h-3 w-3" />
                    </div>
                  </div>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Actividad reciente */}
      <div className="rounded-xl border border-border bg-card p-6">
        <h2 className="mb-4 text-lg font-semibold">Actividad reciente</h2>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Footprints className="mb-3 h-10 w-10 text-muted-foreground/40" />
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

/** Formats seconds into MM:SS or H:MM:SS */
function formatTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const mm = String(minutes).padStart(2, "0");
  const ss = String(seconds).padStart(2, "0");

  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}
