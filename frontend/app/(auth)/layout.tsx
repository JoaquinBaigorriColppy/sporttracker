/**
 * Layout de Autenticacion
 *
 * Diseño split-screen:
 * - Izquierda: formulario de login/registro
 * - Derecha: imagen deportiva con overlay y branding
 *
 * En mobile, la imagen queda como fondo detras del formulario.
 */
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      {/* Columna izquierda - Formulario */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 lg:px-20 xl:px-28">
        <div className="mx-auto w-full max-w-md">
          {/* Logo */}
          <div className="mb-8">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary">
                <svg
                  className="h-6 w-6 text-white"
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

        {/* Contenido sobre la imagen */}
        <div className="relative z-10 flex flex-col items-center justify-center p-16 text-white">
          {/* Icono grande */}
          <div className="mb-8 flex h-24 w-24 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-sm">
            <svg
              className="h-14 w-14"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.841m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"
              />
            </svg>
          </div>

          <h2 className="mb-4 text-center text-3xl font-bold leading-tight">
            Tu mejor version
            <br />
            empieza aca
          </h2>
          <p className="max-w-sm text-center text-lg text-white/70">
            Registra tus carreras, bati tus records y organiza competencias con
            tu equipo.
          </p>

          {/* Stats decorativas */}
          <div className="mt-12 grid grid-cols-3 gap-8 text-center">
            <div>
              <p className="text-3xl font-bold text-accent">5</p>
              <p className="text-sm text-white/60">Deportes</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-accent">&infin;</p>
              <p className="text-sm text-white/60">Carreras</p>
            </div>
            <div>
              <p className="text-3xl font-bold text-accent">1</p>
              <p className="text-sm text-white/60">Equipo</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
