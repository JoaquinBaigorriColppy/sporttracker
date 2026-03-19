"use client";

import { useState } from "react";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";
import { useAuth } from "../../hooks/useAuth";

/**
 * Layout del Dashboard
 *
 * Estructura:
 * ┌──────────────────────────────────┐
 * │ Sidebar │       Header           │
 * │         │─────────────────────── │
 * │  (nav)  │                        │
 * │         │      {children}        │
 * │         │    (contenido de       │
 * │         │     cada pagina)       │
 * └──────────────────────────────────┘
 *
 * En mobile el sidebar es un drawer que se abre/cierra.
 * En desktop esta fijo a la izquierda.
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header onMenuToggle={() => setSidebarOpen(true)} user={user} />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
