"use client";

import { useState } from "react";
import { Save, Loader2 } from "lucide-react";

const SPORTS_OPTIONS = [
  { value: "running", label: "Running" },
  { value: "cycling", label: "Ciclismo" },
  { value: "swimming", label: "Natacion" },
  { value: "duathlon", label: "Duatlon" },
  { value: "triathlon", label: "Triatlon" },
];

export default function PerfilPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // TODO: Cargar desde el backend
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    alias: "",
    bio: "",
    yearsExperience: 0,
    preferredSports: ["running"],
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setSaved(false);
  };

  const toggleSport = (sport: string) => {
    setForm((prev) => ({
      ...prev,
      preferredSports: prev.preferredSports.includes(sport)
        ? prev.preferredSports.filter((s) => s !== sport)
        : [...prev.preferredSports, sport],
    }));
    setSaved(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // TODO: Llamar al backend PATCH /api/users/profile
    await new Promise((resolve) => setTimeout(resolve, 500));
    setIsLoading(false);
    setSaved(true);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Mi Perfil</h1>
        <p className="mt-1 text-muted-foreground">
          Edita tu informacion personal
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-border bg-card p-6"
      >
        {/* Avatar placeholder */}
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-xl font-bold text-white">
            {(form.firstName?.[0] || "U") + (form.lastName?.[0] || "")}
          </div>
          <div>
            <button
              type="button"
              className="text-sm font-medium text-primary hover:text-primary-dark"
            >
              Cambiar foto
            </button>
            <p className="text-xs text-muted-foreground">
              JPG, PNG. Maximo 2MB.
            </p>
          </div>
        </div>

        {/* Nombre y apellido */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Nombre</label>
            <input
              name="firstName"
              type="text"
              maxLength={100}
              value={form.firstName}
              onChange={handleChange}
              className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                         focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium">
              Apellido
            </label>
            <input
              name="lastName"
              type="text"
              maxLength={100}
              value={form.lastName}
              onChange={handleChange}
              className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                         focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* Alias */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Alias / Apodo
          </label>
          <input
            name="alias"
            type="text"
            maxLength={50}
            placeholder="Como te conocen en las carreras"
            value={form.alias}
            onChange={handleChange}
            className="w-full rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                       placeholder:text-muted-foreground
                       focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Bio */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">Bio</label>
          <textarea
            name="bio"
            maxLength={500}
            rows={3}
            placeholder="Conta algo sobre vos y tu relacion con el deporte"
            value={form.bio}
            onChange={handleChange}
            className="w-full resize-none rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                       placeholder:text-muted-foreground
                       focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Anos de experiencia */}
        <div>
          <label className="mb-1.5 block text-sm font-medium">
            Anos de experiencia
          </label>
          <input
            name="yearsExperience"
            type="number"
            min={0}
            max={50}
            value={form.yearsExperience}
            onChange={handleChange}
            className="w-32 rounded-lg border border-border bg-background px-4 py-2.5 text-sm
                       focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Deportes preferidos */}
        <div>
          <label className="mb-2 block text-sm font-medium">
            Deportes que practicas
          </label>
          <div className="flex flex-wrap gap-2">
            {SPORTS_OPTIONS.map((sport) => (
              <button
                key={sport.value}
                type="button"
                onClick={() => toggleSport(sport.value)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  form.preferredSports.includes(sport.value)
                    ? "bg-primary text-white"
                    : "border border-border hover:bg-muted"
                }`}
              >
                {sport.label}
              </button>
            ))}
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
            Guardar cambios
          </button>
          {saved && (
            <span className="text-sm text-success">Cambios guardados</span>
          )}
        </div>
      </form>
    </div>
  );
}
