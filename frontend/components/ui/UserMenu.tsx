"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Settings,
  LogOut,
  ChevronDown,
} from "lucide-react";

/**
 * UserMenu - Menu desplegable del usuario
 *
 * Se muestra en el header del dashboard.
 * Al hacer click en el nombre/avatar, despliega opciones:
 * - Mi Perfil (editar datos personales)
 * - Configuracion (ajustes de la app)
 * - Cerrar Sesion
 *
 * ACCESIBILIDAD:
 * - Se cierra con Escape
 * - Se cierra al hacer click fuera
 * - role="menu" y role="menuitem" para screen readers
 */
interface UserMenuProps {
  user: { firstName: string; lastName: string; email: string } | null;
}

export default function UserMenu({ user }: UserMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  // Cerrar menu al hacer click fuera
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    // Cerrar con Escape
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Incluso si falla el logout en el server, limpiamos el cliente
    }
    router.push("/login");
    router.refresh();
  };

  if (!user) {
    return (
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="h-8 w-8 animate-pulse rounded-full bg-muted" />
        <div className="hidden h-4 w-20 animate-pulse rounded bg-muted md:block" />
      </div>
    );
  }

  const initials =
    (user.firstName?.[0] || "") + (user.lastName?.[0] || "");

  return (
    <div ref={menuRef} className="relative">
      {/* Boton trigger */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 rounded-lg px-3 py-2
                   hover:bg-muted transition-colors"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {/* Avatar con iniciales */}
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full
                      bg-primary text-xs font-bold text-white"
        >
          {initials}
        </div>
        <span className="hidden text-sm font-medium md:inline">
          {user.firstName} {user.lastName}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-muted-foreground transition-transform ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* Menu desplegable */}
      {isOpen && (
        <div
          role="menu"
          className="absolute right-0 top-full mt-2 w-56 rounded-lg border border-border
                     bg-card shadow-lg"
        >
          {/* Info del usuario */}
          <div className="border-b border-border px-4 py-3">
            <p className="text-sm font-medium">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>

          {/* Opciones */}
          <div className="py-1">
            <Link
              href="/dashboard/perfil"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            >
              <User className="h-4 w-4 text-muted-foreground" />
              Mi Perfil
            </Link>
            <Link
              href="/dashboard/configuracion"
              role="menuitem"
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-2.5 text-sm hover:bg-muted transition-colors"
            >
              <Settings className="h-4 w-4 text-muted-foreground" />
              Configuracion
            </Link>
          </div>

          {/* Cerrar sesion */}
          <div className="border-t border-border py-1">
            <button
              role="menuitem"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-danger
                         hover:bg-muted transition-colors"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesion
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
