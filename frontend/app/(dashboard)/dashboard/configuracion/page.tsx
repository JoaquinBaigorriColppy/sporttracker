"use client";

import { useState } from "react";
import { Save, Loader2 } from "lucide-react";

export default function ConfiguracionPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const [config, setConfig] = useState({
    distanceUnit: "km",
    paceUnit: "min/km",
    showProfilePublic: true,
    showHistoryPublic: false,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // TODO: Llamar al backend
    await new Promise((resolve) => setTimeout(resolve, 500));
    setIsLoading(false);
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Configuracion</h1>
        <p className="mt-1 text-muted-foreground">
          Ajusta las preferencias de tu cuenta
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Unidades */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Unidades</h2>
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium">
                Distancia
              </label>
              <select
                value={config.distanceUnit}
                onChange={(e) =>
                  setConfig({ ...config, distanceUnit: e.target.value })
                }
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                           focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="km">Kilometros (km)</option>
                <option value="mi">Millas (mi)</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium">Ritmo</label>
              <select
                value={config.paceUnit}
                onChange={(e) =>
                  setConfig({ ...config, paceUnit: e.target.value })
                }
                className="rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                           focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="min/km">min/km</option>
                <option value="min/mi">min/mi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Privacidad */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Privacidad</h2>
          <div className="space-y-4">
            <label className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Perfil publico</p>
                <p className="text-xs text-muted-foreground">
                  Otros usuarios pueden ver tu nombre y bio
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.showProfilePublic}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    showProfilePublic: e.target.checked,
                  })
                }
                className="h-5 w-5 rounded accent-primary"
              />
            </label>
            <label className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Historial publico</p>
                <p className="text-xs text-muted-foreground">
                  Miembros de tu equipo pueden ver tus carreras
                </p>
              </div>
              <input
                type="checkbox"
                checked={config.showHistoryPublic}
                onChange={(e) =>
                  setConfig({
                    ...config,
                    showHistoryPublic: e.target.checked,
                  })
                }
                className="h-5 w-5 rounded accent-primary"
              />
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="flex items-center gap-2 rounded-lg bg-primary px-6 py-2.5 text-sm
                       font-semibold text-white hover:bg-primary-dark
                       disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Guardar
          </button>
          {saved && (
            <span className="text-sm text-success">Configuracion guardada</span>
          )}
        </div>
      </form>
    </div>
  );
}
