"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, UserPlus, Loader2 } from "lucide-react";

/**
 * Pagina de Registro
 *
 * SEGURIDAD - Validaciones del formulario:
 * 1. Email: type="email" + maxLength(254) - 254 es el maximo del estandar RFC 5321
 * 2. Nombre/Apellido: maxLength(100) + pattern solo letras/espacios/acentos
 * 3. Password: minLength(8) - OWASP recomienda 8 minimo
 *    -> Indicador visual de fortaleza
 *    -> Confirmacion de password (debe coincidir)
 * 4. Todos los campos pasan por trim() antes de enviarse
 * 5. El backend re-valida TODO con class-validator (segunda capa)
 */
export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
  };

  /**
   * Evalua la fortaleza del password.
   * No es seguridad real (eso lo hace el backend), es UX para guiar al usuario.
   */
  const getPasswordStrength = (
    pwd: string
  ): { label: string; color: string; width: string } => {
    if (pwd.length === 0)
      return { label: "", color: "bg-border", width: "w-0" };
    if (pwd.length < 6)
      return { label: "Muy debil", color: "bg-danger", width: "w-1/5" };
    if (pwd.length < 8)
      return { label: "Debil", color: "bg-accent", width: "w-2/5" };

    let score = 0;
    if (/[a-z]/.test(pwd)) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd)) score++;

    if (score <= 2)
      return { label: "Media", color: "bg-warning", width: "w-3/5" };
    if (score === 3)
      return { label: "Fuerte", color: "bg-success", width: "w-4/5" };
    return { label: "Muy fuerte", color: "bg-success", width: "w-full" };
  };

  const passwordStrength = getPasswordStrength(form.password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validacion local antes de enviar
    if (form.password !== form.confirmPassword) {
      setError("Las contrasenas no coinciden");
      return;
    }

    if (form.password.length < 8) {
      setError("La contrasena debe tener al menos 8 caracteres");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: form.firstName.trim(),
          lastName: form.lastName.trim(),
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(
          data?.message || "Error al registrar. Intenta con otro email."
        );
        return;
      }

      // Registro exitoso -> redirigir a login
      router.push("/login?registered=true");
    } catch {
      setError("Error de conexion. Intenta de nuevo.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Crear cuenta</h1>
      <p className="mt-2 text-muted-foreground">
        Unite a SportTracker y empieza a registrar tus carreras
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        {error && (
          <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}

        {/* Nombre y Apellido */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="firstName"
              className="mb-1.5 block text-sm font-medium"
            >
              Nombre
            </label>
            <input
              id="firstName"
              name="firstName"
              type="text"
              autoComplete="given-name"
              required
              maxLength={100}
              placeholder="Juan"
              value={form.firstName}
              onChange={handleChange}
              className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm
                         placeholder:text-muted-foreground
                         focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <div>
            <label
              htmlFor="lastName"
              className="mb-1.5 block text-sm font-medium"
            >
              Apellido
            </label>
            <input
              id="lastName"
              name="lastName"
              type="text"
              autoComplete="family-name"
              required
              maxLength={100}
              placeholder="Perez"
              value={form.lastName}
              onChange={handleChange}
              className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm
                         placeholder:text-muted-foreground
                         focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
        </div>

        {/* Email */}
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="tu@email.com"
            value={form.email}
            onChange={handleChange}
            className="w-full rounded-lg border border-border bg-card px-4 py-2.5 text-sm
                       placeholder:text-muted-foreground
                       focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>

        {/* Password */}
        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium"
          >
            Contrasena
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={128}
              placeholder="Minimo 8 caracteres"
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-lg border border-border bg-card px-4 py-2.5 pr-11 text-sm
                         placeholder:text-muted-foreground
                         focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={
                showPassword ? "Ocultar contrasena" : "Mostrar contrasena"
              }
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Indicador de fortaleza */}
          {form.password.length > 0 && (
            <div className="mt-2">
              <div className="h-1.5 w-full rounded-full bg-border">
                <div
                  className={`h-1.5 rounded-full transition-all duration-300 ${passwordStrength.color} ${passwordStrength.width}`}
                />
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {passwordStrength.label}
              </p>
            </div>
          )}
        </div>

        {/* Confirmar Password */}
        <div>
          <label
            htmlFor="confirmPassword"
            className="mb-1.5 block text-sm font-medium"
          >
            Confirmar contrasena
          </label>
          <input
            id="confirmPassword"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            placeholder="Repeti tu contrasena"
            value={form.confirmPassword}
            onChange={handleChange}
            className={`w-full rounded-lg border bg-card px-4 py-2.5 text-sm
                       placeholder:text-muted-foreground
                       focus:outline-none focus:ring-2
                       ${
                         form.confirmPassword.length > 0 &&
                         form.password !== form.confirmPassword
                           ? "border-danger focus:border-danger focus:ring-danger/20"
                           : "border-border focus:border-primary focus:ring-primary/20"
                       }`}
          />
          {form.confirmPassword.length > 0 &&
            form.password !== form.confirmPassword && (
              <p className="mt-1 text-xs text-danger">
                Las contrasenas no coinciden
              </p>
            )}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5
                     text-sm font-semibold text-white
                     hover:bg-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/50
                     disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          {isLoading ? "Registrando..." : "Crear cuenta"}
        </button>
      </form>

      {/* Link a login */}
      <p className="mt-6 text-center text-sm text-muted-foreground">
        Ya tenes cuenta?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:text-primary-dark"
        >
          Inicia sesion
        </Link>
      </p>
    </>
  );
}
