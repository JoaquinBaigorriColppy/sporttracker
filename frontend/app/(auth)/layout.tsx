import { Medal } from "lucide-react";

/**
 * Layout de Autenticacion
 *
 * Diseño split-screen:
 * - Izquierda: formulario de login/registro (ancho fijo ~480px en desktop)
 * - Derecha: imagen deportiva con overlay y branding (ocupa el resto)
 *
 * En mobile, se muestra un gradiente sutil de fondo detras del formulario.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Columna izquierda - Formulario */}
      <div
        className="flex w-full flex-col items-center justify-center px-6 py-12
                    bg-gradient-to-br from-primary/5 via-transparent to-primary/10
                    lg:w-[480px] lg:shrink-0 lg:bg-none lg:px-12 xl:px-16"
      >
        <div className="w-full max-w-md">
          {/* Logo */}
          <div className="mb-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary">
                <Medal className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-bold tracking-tight">
                SportTracker
              </span>
            </div>
          </div>

          {children}
        </div>
      </div>

      {/* Columna derecha - Imagen deportiva (solo en desktop) */}
      <div className="relative hidden lg:flex lg:flex-1">
        {/*
          Fondo con gradiente deportivo.
          Cuando tengas imagenes reales, reemplaza el div por un <Image>.
          Por ahora usamos un gradiente con patron SVG que simula dinamismo.
        */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary-dark to-[#0f172a]">
          {/* Patron decorativo - lineas de pista de atletismo */}
          <svg
            className="absolute inset-0 h-full w-full opacity-10"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <pattern
                id="track-lines"
                width="60"
                height="60"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 30 Q15 10 30 30 Q45 50 60 30"
                  stroke="white"
                  strokeWidth="1.5"
                  fill="none"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#track-lines)" />
          </svg>
        </div>

        {/* Contenido sobre la imagen - centrado en todo el espacio */}
        <div className="relative z-10 flex w-full flex-col items-center justify-center p-16 text-white">
          {/* Icono grande */}
          <div className="mb-8 flex h-28 w-28 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
            <Medal className="h-16 w-16" />
          </div>

          <h2 className="mb-4 text-center text-4xl font-bold leading-tight">
            Tu mejor version
            <br />
            empieza aca
          </h2>
          <p className="max-w-md text-center text-xl text-white/70">
            Registra tus carreras, bati tus records y organiza competencias con
            tu equipo.
          </p>

          {/* Stats decorativas */}
          <div className="mt-14 grid grid-cols-3 gap-10 text-center">
            <div>
              <p className="text-4xl font-bold text-accent">5</p>
              <p className="text-sm text-white/60">Deportes</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-accent">&infin;</p>
              <p className="text-sm text-white/60">Carreras</p>
            </div>
            <div>
              <p className="text-4xl font-bold text-accent">1</p>
              <p className="text-sm text-white/60">Equipo</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
