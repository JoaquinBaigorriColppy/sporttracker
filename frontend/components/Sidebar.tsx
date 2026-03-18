"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  History,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { clsx } from "clsx";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const navigation = [
  {
    name: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    name: "Calendario",
    href: "/dashboard/calendario",
    icon: Calendar,
  },
  {
    name: "Mi Historial",
    href: "/dashboard/historial",
    icon: History,
  },
  {
    name: "Records",
    href: "/dashboard/records",
    icon: Trophy,
  },
  {
    name: "Equipos",
    href: "/dashboard/equipos",
    icon: Users,
  },
];

/**
 * Sidebar - Navegacion principal del dashboard
 *
 * - En desktop: siempre visible a la izquierda (w-64)
 * - En mobile: se muestra como overlay (drawer) al abrir el menu hamburguesa
 * - El item activo se resalta con fondo y color primario
 */
export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-border px-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary">
          <svg
            className="h-5 w-5 text-white"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={2}
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z"
            />
          </svg>
        </div>
        <span className="text-lg font-bold">SportTracker</span>

        {/* Boton cerrar (solo mobile) */}
        <button
          onClick={onClose}
          className="ml-auto rounded-lg p-1 hover:bg-muted lg:hidden"
          aria-label="Cerrar menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navegacion */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={clsx(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <Icon className={clsx("h-5 w-5", active && "text-primary")} />
              {item.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer del sidebar */}
      <div className="border-t border-border px-6 py-4">
        <p className="text-xs text-muted-foreground">SportTracker v1.0</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Sidebar desktop - siempre visible */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-border lg:bg-card">
        {sidebarContent}
      </aside>

      {/* Sidebar mobile - overlay */}
      {isOpen && (
        <>
          {/* Backdrop oscuro */}
          <div
            className="fixed inset-0 z-40 bg-black/50 lg:hidden"
            onClick={onClose}
            aria-hidden="true"
          />
          {/* Drawer */}
          <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-card shadow-xl lg:hidden">
            {sidebarContent}
          </aside>
        </>
      )}
    </>
  );
}
