"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  Plus,
  KeyRound,
  X,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  Shield,
  User,
  CalendarDays,
  Trophy,
  Clock,
  MapPin,
  Globe,
  Lock,
  UserPlus,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { api, RaceCalendarItem } from "../../../../lib/api";

/* ------------------------------------------------------------------ */
/*  Types (matching backend responses)                                 */
/* ------------------------------------------------------------------ */

interface TeamListItem {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  inviteCode: string;
  createdAt: string;
  memberCount: number;
  myRole: string;
}

interface TeamMember {
  id: string;
  name: string;
  email?: string;
  role: string;
  joinedAt: string;
}

interface TeamRaceSignup {
  userId: string;
  userName: string;
  selectedDistance: number | null;
  status: string;
  resultTimeSeconds: number | null;
  resultPosition: number | null;
}

interface TeamRace {
  race: {
    id: string;
    name: string;
    eventDate: string;
    location: string;
    distances: { distance: number; unit: string; label: string }[];
  };
  signups: TeamRaceSignup[];
}

interface TeamDetail {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  inviteCode: string;
  members: TeamMember[];
  races: TeamRace[];
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function EquiposPage() {
  const [teams, setTeams] = useState<TeamListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Expanded team detail
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [teamDetail, setTeamDetail] = useState<TeamDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Create modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newIsPublic, setNewIsPublic] = useState(true);
  const [creating, setCreating] = useState(false);

  // Join
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  // Copy invite code feedback
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Add race to team
  const [addingRaceTeamId, setAddingRaceTeamId] = useState<string | null>(null);
  const [calendarRaces, setCalendarRaces] = useState<RaceCalendarItem[]>([]);

  // Result modal
  const [resultModal, setResultModal] = useState<{
    teamId: string;
    raceId: string;
    signup: TeamRaceSignup;
  } | null>(null);
  const [resultTime, setResultTime] = useState("");
  const [resultPosition, setResultPosition] = useState("");
  const [savingResult, setSavingResult] = useState(false);

  /* ---- Fetch teams ---- */
  const fetchTeams = useCallback(async () => {
    try {
      const data = await api.getTeams();
      setTeams(data as unknown as TeamListItem[]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al cargar equipos");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  /* ---- Expand team -> fetch detail ---- */
  async function handleExpand(teamId: string) {
    if (expandedTeamId === teamId) {
      setExpandedTeamId(null);
      setTeamDetail(null);
      return;
    }

    setExpandedTeamId(teamId);
    setDetailLoading(true);
    try {
      const detail = await api.getTeamDetail(teamId);
      setTeamDetail(detail as unknown as TeamDetail);
    } catch {
      setTeamDetail(null);
    }
    setDetailLoading(false);
  }

  /* ---- Create team ---- */
  async function handleCreateTeam() {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await api.createTeam({
        name: newName.trim(),
        description: newDescription.trim() || undefined,
        isPublic: newIsPublic,
      });
      setNewName("");
      setNewDescription("");
      setNewIsPublic(true);
      setShowCreateModal(false);
      await fetchTeams();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al crear equipo");
    }
    setCreating(false);
  }

  /* ---- Join team ---- */
  async function handleJoinTeam() {
    const code = joinCode.trim();
    if (!code) return;
    setJoining(true);
    setJoinError(null);
    try {
      await api.joinTeam(code);
      setJoinCode("");
      setShowJoinInput(false);
      await fetchTeams();
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : "Codigo invalido");
    }
    setJoining(false);
  }

  /* ---- Copy invite code ---- */
  function handleCopyCode(code: string) {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  /* ---- Add race from calendar to team ---- */
  async function handleShowAddRace(teamId: string) {
    if (addingRaceTeamId === teamId) {
      setAddingRaceTeamId(null);
      return;
    }
    setAddingRaceTeamId(teamId);
    // Fetch calendar races
    try {
      const races = await api.getCalendar({
        dateFrom: new Date().toISOString().split("T")[0],
      });
      setCalendarRaces(races);
    } catch {
      setCalendarRaces([]);
    }
  }

  async function handleSignupForRace(teamId: string, raceId: string, distance?: number) {
    try {
      await api.signupForRace(teamId, raceId, { selectedDistance: distance });
      // Refresh detail
      const detail = await api.getTeamDetail(teamId);
      setTeamDetail(detail as unknown as TeamDetail);
    } catch {
      // ignore
    }
  }

  /* ---- Save result ---- */
  async function handleSaveResult() {
    if (!resultModal) return;
    setSavingResult(true);
    try {
      // Parse time string "H:MM:SS" to seconds
      let timeSeconds: number | undefined;
      if (resultTime) {
        const parts = resultTime.split(":").map(Number);
        if (parts.length === 3) {
          timeSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
        } else if (parts.length === 2) {
          timeSeconds = parts[0] * 60 + parts[1];
        }
      }

      await api.updateRaceResult(resultModal.teamId, resultModal.raceId, {
        status: "completed",
        resultTimeSeconds: timeSeconds,
        resultPosition: resultPosition ? parseInt(resultPosition) : undefined,
      });

      // Refresh detail
      const detail = await api.getTeamDetail(resultModal.teamId);
      setTeamDetail(detail as unknown as TeamDetail);
      setResultModal(null);
      setResultTime("");
      setResultPosition("");
    } catch {
      // ignore
    }
    setSavingResult(false);
  }

  /* ---- Helpers ---- */
  function formatDate(d: string) {
    return new Date(d + "T12:00:00").toLocaleDateString("es-AR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function formatTimeSeconds(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    const pad = (n: number) => String(n).padStart(2, "0");
    return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
  }

  const statusLabel: Record<string, string> = {
    signed_up: "Anotado",
    confirmed: "Confirmado",
    completed: "Completado",
    dns: "DNS",
    dnf: "DNF",
  };

  const statusColor: Record<string, string> = {
    signed_up: "bg-warning/10 text-warning",
    confirmed: "bg-success/10 text-success",
    completed: "bg-primary/10 text-primary",
    dns: "bg-muted text-muted-foreground",
    dnf: "bg-danger/10 text-danger",
  };

  /* ---- Loading state ---- */
  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  /* ------------------------------------------------------------------ */
  /*  Render                                                             */
  /* ------------------------------------------------------------------ */

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Equipos</h1>
          <p className="mt-1 text-muted-foreground">
            Crea un equipo o unite a uno existente con un codigo de invitacion
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowJoinInput(!showJoinInput)}
            className="flex items-center gap-2 rounded-lg border border-border px-4 py-2.5
                       text-sm font-medium hover:bg-muted"
          >
            <KeyRound className="h-4 w-4" />
            Unirme
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm
                       font-semibold text-white hover:bg-primary-dark"
          >
            <Plus className="h-4 w-4" />
            Crear equipo
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Join input */}
      {showJoinInput && (
        <div className="space-y-2">
          <div className="flex gap-2 rounded-xl border border-border bg-card p-4">
            <input
              type="text"
              value={joinCode}
              onChange={(e) => { setJoinCode(e.target.value); setJoinError(null); }}
              placeholder="Codigo de invitacion"
              maxLength={20}
              onKeyDown={(e) => e.key === "Enter" && handleJoinTeam()}
              className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                         placeholder:text-muted-foreground
                         focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button
              onClick={handleJoinTeam}
              disabled={joining}
              className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold
                         text-white hover:bg-primary-dark disabled:opacity-50"
            >
              {joining && <Loader2 className="h-4 w-4 animate-spin" />}
              Unirme
            </button>
          </div>
          {joinError && (
            <p className="text-sm text-danger">{joinError}</p>
          )}
        </div>
      )}

      {/* Team list */}
      {teams.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="text-muted-foreground">No perteneces a ningun equipo.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Crea uno para coordinar carreras con tus companeros.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {teams.map((team) => {
            const isExpanded = expandedTeamId === team.id;

            return (
              <div key={team.id} className="rounded-xl border border-border bg-card overflow-hidden">
                {/* Card header */}
                <button
                  onClick={() => handleExpand(team.id)}
                  className="flex w-full items-center justify-between p-5 text-left hover:bg-muted/50"
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <Users className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{team.name}</h3>
                        {team.isPublic ? (
                          <Globe className="h-3.5 w-3.5 text-muted-foreground" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                        )}
                      </div>
                      {team.description && (
                        <p className="mt-0.5 text-sm text-muted-foreground line-clamp-1">
                          {team.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <User className="h-3.5 w-3.5" />
                      {team.memberCount}
                    </span>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        team.myRole === "admin"
                          ? "bg-accent/10 text-accent"
                          : "bg-primary/10 text-primary"
                      }`}
                    >
                      {team.myRole === "admin" ? "Admin" : "Miembro"}
                    </span>

                    <button
                      onClick={(e) => { e.stopPropagation(); handleCopyCode(team.inviteCode); }}
                      className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1 text-xs font-mono
                                 text-muted-foreground hover:bg-muted"
                      title="Copiar codigo de invitacion"
                    >
                      {copiedCode === team.inviteCode ? (
                        <Check className="h-3 w-3 text-success" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {team.inviteCode}
                    </button>

                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-border">
                    {detailLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      </div>
                    ) : teamDetail && teamDetail.id === team.id ? (
                      <>
                        {/* Members */}
                        <div className="p-5">
                          <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            Miembros ({teamDetail.members.length})
                          </h4>
                          <div className="space-y-2">
                            {teamDetail.members.map((member) => (
                              <div
                                key={member.id}
                                className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-2.5"
                              >
                                <div className="flex items-center gap-3">
                                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-medium">
                                    {member.name.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                                  </div>
                                  <span className="text-sm font-medium">{member.name}</span>
                                </div>
                                <div className="flex items-center gap-3">
                                  <span className="text-xs text-muted-foreground">
                                    Desde {formatDate(member.joinedAt)}
                                  </span>
                                  <span
                                    className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                      member.role === "admin"
                                        ? "bg-accent/10 text-accent"
                                        : "bg-muted text-muted-foreground"
                                    }`}
                                  >
                                    {member.role === "admin" && <Shield className="h-3 w-3" />}
                                    {member.role === "admin" ? "Admin" : "Miembro"}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Races */}
                        <div className="border-t border-border p-5">
                          <div className="mb-3 flex items-center justify-between">
                            <h4 className="flex items-center gap-2 text-sm font-semibold">
                              <Trophy className="h-4 w-4 text-muted-foreground" />
                              Carreras del equipo ({teamDetail.races.length})
                            </h4>
                            <button
                              onClick={() => handleShowAddRace(team.id)}
                              className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                            >
                              <Plus className="h-3 w-3" />
                              Agregar carrera
                            </button>
                          </div>

                          {/* Add race picker */}
                          {addingRaceTeamId === team.id && (
                            <div className="mb-4 rounded-lg border border-border bg-background p-4">
                              <p className="mb-2 text-xs font-medium text-muted-foreground">
                                Selecciona una carrera del calendario:
                              </p>
                              {calendarRaces.length === 0 ? (
                                <p className="py-2 text-center text-xs text-muted-foreground">
                                  No hay carreras futuras en el calendario.
                                </p>
                              ) : (
                                <div className="max-h-48 space-y-2 overflow-y-auto">
                                  {calendarRaces.slice(0, 10).map((race) => (
                                    <button
                                      key={race.id}
                                      onClick={() => handleSignupForRace(team.id, race.id, race.distances?.[0]?.distance)}
                                      className="flex w-full items-center justify-between rounded-lg border border-border
                                                 px-3 py-2.5 text-left text-sm hover:bg-muted"
                                    >
                                      <div>
                                        <span className="font-medium">{race.name}</span>
                                        <span className="ml-2 text-xs text-muted-foreground">
                                          {formatDate(race.eventDate)} - {race.location}
                                        </span>
                                      </div>
                                      <span className="text-xs text-muted-foreground">
                                        {race.distances?.map((d) => d.label).join(", ")}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          {teamDetail.races.length === 0 ? (
                            <p className="py-4 text-center text-sm text-muted-foreground">
                              No hay carreras agregadas todavia.
                            </p>
                          ) : (
                            <div className="space-y-4">
                              {teamDetail.races.map((tr) => {
                                const isPast = new Date(tr.race.eventDate + "T23:59:59") < new Date();
                                return (
                                  <div
                                    key={tr.race.id}
                                    className="rounded-lg border border-border bg-background overflow-hidden"
                                  >
                                    <div className="flex items-center justify-between px-4 py-3 bg-muted/30">
                                      <div>
                                        <h5 className="text-sm font-semibold">{tr.race.name}</h5>
                                        <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                                          <span className="flex items-center gap-1">
                                            <CalendarDays className="h-3 w-3" />
                                            {formatDate(tr.race.eventDate)}
                                          </span>
                                          <span className="flex items-center gap-1">
                                            <MapPin className="h-3 w-3" />
                                            {tr.race.location}
                                          </span>
                                        </div>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs text-muted-foreground">
                                          {tr.race.distances?.map((d: { label: string }) => d.label).join(" / ")}
                                        </span>
                                        {isPast && (
                                          <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                                            Finalizada
                                          </span>
                                        )}
                                      </div>
                                    </div>

                                    {/* Signups */}
                                    {tr.signups.length > 0 ? (
                                      <div className="divide-y divide-border">
                                        {tr.signups.map((signup) => (
                                          <div
                                            key={signup.userId}
                                            className="flex items-center justify-between px-4 py-2.5"
                                          >
                                            <div className="flex items-center gap-3">
                                              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium">
                                                {signup.userName.split(" ").map((n) => n[0]).join("").slice(0, 2)}
                                              </div>
                                              <span className="text-sm">{signup.userName}</span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                              {signup.selectedDistance && (
                                                <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                                                  {signup.selectedDistance}K
                                                </span>
                                              )}
                                              <span
                                                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                                  statusColor[signup.status] ?? "bg-muted text-muted-foreground"
                                                }`}
                                              >
                                                {statusLabel[signup.status] ?? signup.status}
                                              </span>
                                              {signup.resultTimeSeconds && (
                                                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                                  <Clock className="h-3 w-3" />
                                                  {formatTimeSeconds(signup.resultTimeSeconds)}
                                                </span>
                                              )}
                                              {signup.resultPosition != null && (
                                                <span className="text-xs font-medium text-accent">
                                                  #{signup.resultPosition}
                                                </span>
                                              )}
                                              {isPast && signup.status !== "completed" && (
                                                <button
                                                  onClick={() => {
                                                    setResultModal({ teamId: team.id, raceId: tr.race.id, signup });
                                                    setResultTime("");
                                                    setResultPosition("");
                                                  }}
                                                  className="rounded-md border border-border px-2 py-0.5 text-xs hover:bg-muted"
                                                >
                                                  + Resultado
                                                </button>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="px-4 py-3 text-center text-xs text-muted-foreground">
                                        Nadie se anoto todavia.
                                      </p>
                                    )}

                                    {/* Sign up button */}
                                    {!isPast && !tr.signups.some((s) => s.userId === teamDetail.members.find((m) => m.role === "admin")?.id) && (
                                      <div className="border-t border-border px-4 py-2.5">
                                        <button
                                          onClick={() => handleSignupForRace(team.id, tr.race.id, tr.race.distances?.[0]?.distance)}
                                          className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                                        >
                                          <UserPlus className="h-3 w-3" />
                                          Anotarme
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ---- Create team modal ---- */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">Crear equipo</h2>
              <button onClick={() => setShowCreateModal(false)} className="rounded-lg p-1.5 hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">
                  Nombre del equipo <span className="text-danger">*</span>
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={100}
                  placeholder="Ej: Running Club Buenos Aires"
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                             placeholder:text-muted-foreground
                             focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <p className="mt-1 text-xs text-muted-foreground">{newName.length}/100</p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Descripcion</label>
                <textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  rows={3}
                  placeholder="Descripcion del equipo (opcional)"
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                             placeholder:text-muted-foreground resize-none
                             focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Visibilidad</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setNewIsPublic(true)}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium ${
                      newIsPublic ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                    }`}
                  >
                    <Globe className="h-4 w-4" /> Publico
                  </button>
                  <button
                    onClick={() => setNewIsPublic(false)}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium ${
                      !newIsPublic ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted"
                    }`}
                  >
                    <Lock className="h-4 w-4" /> Privado
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreateTeam}
                disabled={!newName.trim() || creating}
                className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold
                           text-white hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                Crear
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---- Result modal ---- */}
      {resultModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="mx-4 w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">Agregar resultado</h2>
              <button onClick={() => setResultModal(null)} className="rounded-lg p-1.5 hover:bg-muted">
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-4 text-sm text-muted-foreground">
              {resultModal.signup.userName}
            </p>

            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium">Tiempo</label>
                <input
                  type="text"
                  value={resultTime}
                  onChange={(e) => setResultTime(e.target.value)}
                  placeholder="Ej: 1:45:30"
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                             placeholder:text-muted-foreground
                             focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium">Posicion general</label>
                <input
                  type="number"
                  value={resultPosition}
                  onChange={(e) => setResultPosition(e.target.value)}
                  placeholder="Ej: 42"
                  min={1}
                  className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                             placeholder:text-muted-foreground
                             focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setResultModal(null)}
                className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
              >
                Cancelar
              </button>
              <button
                onClick={handleSaveResult}
                disabled={savingResult}
                className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold
                           text-white hover:bg-primary-dark disabled:opacity-50"
              >
                {savingResult && <Loader2 className="h-4 w-4 animate-spin" />}
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
