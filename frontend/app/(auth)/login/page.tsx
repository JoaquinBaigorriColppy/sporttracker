"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LogIn, Loader2 } from "lucide-react";

/**
 * Pagina de Login
 *
 * SEGURIDAD - Sanitizacion del formulario:
 * 1. type="email" -> el navegador valida formato de email nativo
 * 2. required -> no permite enviar campos vacios
 * 3. maxLength -> limita longitud para prevenir payloads gigantes
 * 4. trim() en el submit -> elimina espacios al inicio/final
 * 5. NO mostramos si el email existe o no (previene enumeracion de usuarios)
 *    -> El mensaje de error es generico: "Credenciales incorrectas"
 * 6. El password NUNCA se loguea ni se guarda en estado mas del necesario
 *
 * El backend tiene su propia validacion (class-validator) como segunda capa.
 */
export default function LoginPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email.trim().toLowerCase(),
          password: form.password,
        }),
      });

      if (!res.ok) {
        // Mensaje generico: NUNCA revelar si el email existe o no
        // (previene ataques de enumeracion de usuarios)
        setError("Email o contrasena incorrectos");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Error de conexion. Intenta de nuevo.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold tracking-tight">Iniciar sesion</h1>
      <p className="mt-2 text-muted-foreground">
        Ingresa tus credenciales para acceder a tu cuenta
      </p>

      <form onSubmit={handleSubmit} className="mt-8 space-y-5">
        {error && (
          <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
            {error}
          </div>
        )}

        {/* Email */}
        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium"
          >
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
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="password" className="block text-sm font-medium">
              Contrasena
            </label>
            <Link
              href="/login"
              className="text-xs text-primary hover:text-primary-dark"
            >
              Olvidaste tu contrasena?
            </Link>
          </div>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              minLength={6}
              maxLength={128}
              placeholder="Tu contrasena"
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
              aria-label={showPassword ? "Ocultar contrasena" : "Mostrar contrasena"}
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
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
            <LogIn className="h-4 w-4" />
          )}
          {isLoading ? "Ingresando..." : "Ingresar"}
        </button>
      </form>

      {/* Link a registro */}
      <p className="mt-8 text-center text-sm text-muted-foreground">
        No tenes cuenta?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary hover:text-primary-dark"
        >
          Registrate
        </Link>
      </p>
    </>
  );
}
