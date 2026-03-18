"use client";

import { useState } from "react";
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
} from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface TeamMember {
  id: string;
  name: string;
  role: "Admin" | "Miembro";
  joinedDate: string;
}

interface RaceSignup {
  memberId: string;
  memberName: string;
  distance: string;
  status: "Confirmado" | "Pendiente" | "Completado";
  resultTime?: string;
  resultPosition?: number;
}

interface TeamRace {
  id: string;
  name: string;
  date: string;
  location: string;
  distances: string[];
  signups: RaceSignup[];
}

interface Team {
  id: string;
  name: string;
  description: string;
  isPublic: boolean;
  inviteCode: string;
  members: TeamMember[];
  races: TeamRace[];
}

/* ------------------------------------------------------------------ */
/*  Sample data                                                        */
/* ------------------------------------------------------------------ */

const INITIAL_TEAMS: Team[] = [
  {
    id: "team-1",
    name: "Running Club Buenos Aires",
    description:
      "Grupo de corredores apasionados que entrenamos juntos en Buenos Aires. Nos preparamos para maratones, medias maratones y carreras de calle.",
    isPublic: true,
    inviteCode: "RCBA-2026",
    members: [
      { id: "m1", name: "Paco Baigorri", role: "Admin", joinedDate: "2025-06-15" },
      { id: "m2", name: "Lucia Fernandez", role: "Miembro", joinedDate: "2025-08-20" },
      { id: "m3", name: "Martin Gonzalez", role: "Miembro", joinedDate: "2025-09-10" },
    ],
    races: [
      {
        id: "r1",
        name: "Media Maraton de Buenos Aires",
        date: "2026-04-19",
        location: "Buenos Aires, CABA",
        distances: ["10K", "21K"],
        signups: [
          { memberId: "m1", memberName: "Paco Baigorri", distance: "21K", status: "Confirmado" },
          { memberId: "m2", memberName: "Lucia Fernandez", distance: "21K", status: "Confirmado" },
          { memberId: "m3", memberName: "Martin Gonzalez", distance: "10K", status: "Pendiente" },
        ],
      },
      {
        id: "r2",
        name: "Maraton de Rosario",
        date: "2026-05-10",
        location: "Rosario, Santa Fe",
        distances: ["10K", "21K", "42K"],
        signups: [
          { memberId: "m1", memberName: "Paco Baigorri", distance: "42K", status: "Confirmado" },
          { memberId: "m2", memberName: "Lucia Fernandez", distance: "21K", status: "Pendiente" },
        ],
      },
    ],
  },
];

const AVAILABLE_RACES = [
  { id: "r3", name: "Corrida de San Isidro", date: "2026-06-07", location: "San Isidro, Buenos Aires", distances: ["5K", "10K"] },
  { id: "r4", name: "Trail de Tandil", date: "2026-07-12", location: "Tandil, Buenos Aires", distances: ["15K", "30K", "50K"] },
];

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function EquiposPage() {
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinInput, setShowJoinInput] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Create form state
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newIsPublic, setNewIsPublic] = useState(true);

  // Add race state
  const [addingRaceTeamId, setAddingRaceTeamId] = useState<string | null>(null);

  // Result modal state
  const [resultModal, setResultModal] = useState<{
    teamId: string;
    raceId: string;
    signup: RaceSignup;
  } | null>(null);
  const [resultTime, setResultTime] = useState("");
  const [resultPosition, setResultPosition] = useState("");

  /* ---- handlers ---- */

  function handleCreateTeam() {
    if (!newName.trim()) return;
    const team: Team = {
      id: `team-${Date.now()}`,
      name: newName.trim(),
      description: newDescription.trim(),
      isPublic: newIsPublic,
      inviteCode: newName.trim().replace(/\s+/g, "").slice(0, 4).toUpperCase() + "-" + Math.random().toString(36).slice(2, 6).toUpperCase(),
      members: [{ id: "m1", name: "Paco Baigorri", role: "Admin", joinedDate: new Date().toISOString().slice(0, 10) }],
      races: [],
    };
    setTeams((prev) => [...prev, team]);
    setNewName("");
    setNewDescription("");
    setNewIsPublic(true);
    setShowCreateModal(false);
  }

  function handleJoinTeam() {
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    const found = teams.find((t) => t.inviteCode === code);
    if (found) {
      const alreadyMember = found.members.some((m) => m.id === "m1");
      if (!alreadyMember) {
        setTeams((prev) =>
          prev.map((t) =>
            t.id === found.id
              ? {
                  ...t,
                  members: [
                    ...t.members,
                    { id: "m1", name: "Paco Baigorri", role: "Miembro", joinedDate: new Date().toISOString().slice(0, 10) },
                  ],
                }
              : t
          )
        );
      }
    }
    setJoinCode("");
    setShowJoinInput(false);
  }

  function handleCopyCode(code: string) {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  }

  function handleAddRace(teamId: string, raceTemplate: (typeof AVAILABLE_RACES)[number]) {
    const newRace: TeamRace = {
      id: raceTemplate.id + "-" + Date.now(),
      name: raceTemplate.name,
      date: raceTemplate.date,
      location: raceTemplate.location,
      distances: raceTemplate.distances,
      signups: [],
    };
    setTeams((prev) => prev.map((t) => (t.id === teamId ? { ...t, races: [...t.races, newRace] } : t)));
    setAddingRaceTeamId(null);
  }

  function handleSaveResult() {
    if (!resultModal) return;
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== resultModal.teamId) return t;
        return {
          ...t,
          races: t.races.map((r) => {
            if (r.id !== resultModal.raceId) return r;
            return {
              ...r,
              signups: r.signups.map((s) => {
                if (s.memberId !== resultModal.signup.memberId) return s;
                return {
                  ...s,
                  status: "Completado" as const,
                  resultTime: resultTime || undefined,
                  resultPosition: resultPosition ? parseInt(resultPosition) : undefined,
                };
              }),
            };
          }),
        };
      })
    );
    setResultModal(null);
    setResultTime("");
    setResultPosition("");
  }

  function formatDate(d: string) {
    return new Date(d + "T12:00:00").toLocaleDateString("es-AR", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  const statusColor: Record<string, string> = {
    Confirmado: "bg-success/10 text-success",
    Pendiente: "bg-warning/10 text-warning",
    Completado: "bg-primary/10 text-primary",
  };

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

      {/* Join team input */}
      {showJoinInput && (
        <div className="flex gap-2 rounded-xl border border-border bg-card p-4">
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="Codigo de invitacion"
            maxLength={20}
            onKeyDown={(e) => e.key === "Enter" && handleJoinTeam()}
            className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                       placeholder:text-muted-foreground
                       focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            onClick={handleJoinTeam}
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white
                       hover:bg-primary-dark"
          >
            Unirme
          </button>
        </div>
      )}

      {/* Team list */}
      {teams.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Users className="mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="text-muted-foreground">No perteneces a ningun equipo.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Crea uno para coordinar carreras con tus companeros de entrenamiento.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {teams.map((team) => {
            const isExpanded = expandedTeamId === team.id;
            const myMembership = team.members.find((m) => m.id === "m1");

            return (
              <div key={team.id} className="rounded-xl border border-border bg-card overflow-hidden">
                {/* Card header */}
                <button
                  onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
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
                    {/* Member count */}
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <User className="h-3.5 w-3.5" />
                      {team.members.length}
                    </span>

                    {/* Role badge */}
                    {myMembership && (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          myMembership.role === "Admin"
                            ? "bg-accent/10 text-accent"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {myMembership.role}
                      </span>
                    )}

                    {/* Invite code */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopyCode(team.inviteCode);
                      }}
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
                    {/* Members section */}
                    <div className="p-5">
                      <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        Miembros ({team.members.length})
                      </h4>
                      <div className="space-y-2">
                        {team.members.map((member) => (
                          <div
                            key={member.id}
                            className="flex items-center justify-between rounded-lg border border-border bg-background px-4 py-2.5"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-muted text-sm font-medium">
                                {member.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)}
                              </div>
                              <span className="text-sm font-medium">{member.name}</span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground">
                                Desde {formatDate(member.joinedDate)}
                              </span>
                              <span
                                className={`flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
                                  member.role === "Admin"
                                    ? "bg-accent/10 text-accent"
                                    : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {member.role === "Admin" && <Shield className="h-3 w-3" />}
                                {member.role}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Races section */}
                    <div className="border-t border-border p-5">
                      <div className="mb-3 flex items-center justify-between">
                        <h4 className="flex items-center gap-2 text-sm font-semibold">
                          <Trophy className="h-4 w-4 text-muted-foreground" />
                          Carreras del equipo ({team.races.length})
                        </h4>
                        <button
                          onClick={() =>
                            setAddingRaceTeamId(addingRaceTeamId === team.id ? null : team.id)
                          }
                          className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium
                                     hover:bg-muted"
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
                          <div className="space-y-2">
                            {AVAILABLE_RACES.map((race) => (
                              <button
                                key={race.id}
                                onClick={() => handleAddRace(team.id, race)}
                                className="flex w-full items-center justify-between rounded-lg border border-border
                                           px-3 py-2.5 text-left text-sm hover:bg-muted"
                              >
                                <div>
                                  <span className="font-medium">{race.name}</span>
                                  <span className="ml-2 text-xs text-muted-foreground">
                                    {formatDate(race.date)} - {race.location}
                                  </span>
                                </div>
                                <span className="text-xs text-muted-foreground">
                                  {race.distances.join(", ")}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {team.races.length === 0 ? (
                        <p className="py-4 text-center text-sm text-muted-foreground">
                          No hay carreras agregadas todavia.
                        </p>
                      ) : (
                        <div className="space-y-4">
                          {team.races.map((race) => {
                            const isPast = new Date(race.date + "T23:59:59") < new Date();
                            return (
                              <div
                                key={race.id}
                                className="rounded-lg border border-border bg-background overflow-hidden"
                              >
                                <div className="flex items-center justify-between px-4 py-3 bg-muted/30">
                                  <div>
                                    <h5 className="text-sm font-semibold">{race.name}</h5>
                                    <div className="mt-0.5 flex items-center gap-3 text-xs text-muted-foreground">
                                      <span className="flex items-center gap-1">
                                        <CalendarDays className="h-3 w-3" />
                                        {formatDate(race.date)}
                                      </span>
                                      <span className="flex items-center gap-1">
                                        <MapPin className="h-3 w-3" />
                                        {race.location}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-muted-foreground">
                                      {race.distances.join(" / ")}
                                    </span>
                                    {isPast && (
                                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                                        Finalizada
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* Signups table */}
                                {race.signups.length > 0 ? (
                                  <div className="divide-y divide-border">
                                    {race.signups.map((signup) => (
                                      <div
                                        key={signup.memberId}
                                        className="flex items-center justify-between px-4 py-2.5"
                                      >
                                        <div className="flex items-center gap-3">
                                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium">
                                            {signup.memberName
                                              .split(" ")
                                              .map((n) => n[0])
                                              .join("")
                                              .slice(0, 2)}
                                          </div>
                                          <span className="text-sm">{signup.memberName}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium">
                                            {signup.distance}
                                          </span>
                                          <span
                                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                                              statusColor[signup.status] ?? ""
                                            }`}
                                          >
                                            {signup.status}
                                          </span>
                                          {signup.resultTime && (
                                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                              <Clock className="h-3 w-3" />
                                              {signup.resultTime}
                                            </span>
                                          )}
                                          {signup.resultPosition != null && (
                                            <span className="text-xs font-medium text-accent">
                                              #{signup.resultPosition}
                                            </span>
                                          )}
                                          {isPast && signup.status !== "Completado" && (
                                            <button
                                              onClick={() => {
                                                setResultModal({
                                                  teamId: team.id,
                                                  raceId: race.id,
                                                  signup,
                                                });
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

                                {/* Sign up button (for upcoming races) */}
                                {!isPast && !race.signups.some((s) => s.memberId === "m1") && (
                                  <div className="border-t border-border px-4 py-2.5">
                                    <button
                                      onClick={() => {
                                        setTeams((prev) =>
                                          prev.map((t) => {
                                            if (t.id !== team.id) return t;
                                            return {
                                              ...t,
                                              races: t.races.map((r) => {
                                                if (r.id !== race.id) return r;
                                                return {
                                                  ...r,
                                                  signups: [
                                                    ...r.signups,
                                                    {
                                                      memberId: "m1",
                                                      memberName: "Paco Baigorri",
                                                      distance: r.distances[0],
                                                      status: "Pendiente",
                                                    },
                                                  ],
                                                };
                                              }),
                                            };
                                          })
                                        );
                                      }}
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
              <button
                onClick={() => setShowCreateModal(false)}
                className="rounded-lg p-1.5 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Nombre */}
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

              {/* Descripcion */}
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

              {/* Publico / Privado toggle */}
              <div>
                <label className="mb-1.5 block text-sm font-medium">Visibilidad</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setNewIsPublic(true)}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium ${
                      newIsPublic
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    <Globe className="h-4 w-4" />
                    Publico
                  </button>
                  <button
                    onClick={() => setNewIsPublic(false)}
                    className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium ${
                      !newIsPublic
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border hover:bg-muted"
                    }`}
                  >
                    <Lock className="h-4 w-4" />
                    Privado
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
                disabled={!newName.trim()}
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white
                           hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed"
              >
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
              <button
                onClick={() => setResultModal(null)}
                className="rounded-lg p-1.5 hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mb-4 text-sm text-muted-foreground">
              {resultModal.signup.memberName} - {resultModal.signup.distance}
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
                className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white
                           hover:bg-primary-dark"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
