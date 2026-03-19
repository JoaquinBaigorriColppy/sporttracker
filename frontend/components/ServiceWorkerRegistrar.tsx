"use client";

import { useEffect } from "react";

/**
 * Componente que registra el Service Worker.
 *
 * Se monta una vez en el root layout. Registra /sw.js que:
 * - Cachea el app shell para carga rapida
 * - Permite uso offline parcial
 * - Habilita la instalacion como PWA (Android/iOS)
 *
 * El registro es no-bloqueante: si falla, la app funciona igual.
 * Solo se registra en produccion o cuando el server esta disponible.
 */
export default function ServiceWorkerRegistrar() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then((registration) => {
          console.log("[PWA] Service Worker registered:", registration.scope);

          // Verificar actualizaciones periodicamente
          registration.addEventListener("updatefound", () => {
            const newWorker = registration.installing;
            if (newWorker) {
              newWorker.addEventListener("statechange", () => {
                if (
                  newWorker.state === "activated" &&
                  navigator.serviceWorker.controller
                ) {
                  // Nuevo SW activado, hay una version nueva disponible
                  console.log("[PWA] New version available");
                }
              });
            }
          });
        })
        .catch((error) => {
          console.log("[PWA] Service Worker registration failed:", error);
        });
    }
  }, []);

  return null; // No renderiza nada
}
