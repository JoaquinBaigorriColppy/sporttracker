"use client";

import { Menu } from "lucide-react";
import UserMenu from "./ui/UserMenu";

interface HeaderProps {
  onMenuToggle: () => void;
  user: { firstName: string; lastName: string; email: string } | null;
}

/**
 * Header del Dashboard
 *
 * Contiene:
 * - Boton hamburguesa (solo mobile, abre el sidebar)
 * - Titulo de la seccion (opcional, se puede expandir)
 * - UserMenu (dropdown del usuario a la derecha)
 */
export default function Header({ onMenuToggle, user }: HeaderProps) {
  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-card px-4 lg:px-6">
      {/* Izquierda: hamburguesa + titulo */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuToggle}
          className="rounded-lg p-2 hover:bg-muted lg:hidden"
          aria-label="Abrir menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </div>

      {/* Derecha: User Menu */}
      <div className="flex items-center gap-4">
        <UserMenu user={user} />
      </div>
    </header>
  );
}
