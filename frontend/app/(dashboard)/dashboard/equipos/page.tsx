"use client";

import { useState } from "react";
import { Users, Plus, KeyRound } from "lucide-react";

export default function EquiposPage() {
  const [showJoinInput, setShowJoinInput] = useState(false);

  return (
    <div className="space-y-6">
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
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm
                       font-semibold text-white hover:bg-primary-dark"
          >
            <Plus className="h-4 w-4" />
            Crear equipo
          </button>
        </div>
      </div>

      {/* Input para codigo de invitacion */}
      {showJoinInput && (
        <div className="flex gap-2 rounded-xl border border-border bg-card p-4">
          <input
            type="text"
            placeholder="Codigo de invitacion"
            maxLength={20}
            className="flex-1 rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                       placeholder:text-muted-foreground
                       focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <button
            className="rounded-lg bg-primary px-6 py-2.5 text-sm font-semibold text-white
                       hover:bg-primary-dark"
          >
            Unirme
          </button>
        </div>
      )}

      {/* Lista de equipos - placeholder */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Users className="mb-3 h-12 w-12 text-muted-foreground/40" />
          <p className="text-muted-foreground">
            No perteneces a ningun equipo.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Crea uno para coordinar carreras con tus companeros de
            entrenamiento.
          </p>
        </div>
      </div>
    </div>
  );
}
