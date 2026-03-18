"use client";

import { useState } from "react";
import Sidebar from "../../components/Sidebar";
import Header from "../../components/Header";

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

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="flex flex-1 flex-col overflow-hidden">
        <Header onMenuToggle={() => setSidebarOpen(true)} />

        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
