import { NextRequest, NextResponse } from 'next/server';

/**
 * Middleware de Next.js - Proteccion de rutas
 *
 * Este archivo se ejecuta ANTES de que se renderice cualquier pagina.
 * Next.js lo ejecuta en el Edge Runtime (rapido, sin Node.js completo).
 *
 * LOGICA:
 * - Si el usuario NO tiene cookie accessToken y visita /dashboard/* -> redirect a /login
 * - Si el usuario SI tiene cookie y visita /login o /register -> redirect a /dashboard
 *   (no tiene sentido mostrar login si ya esta autenticado)
 *
 * NOTA: Este middleware solo verifica que la cookie EXISTE, no que sea valida.
 * La validacion real del JWT la hace el backend cuando el frontend hace un API call.
 * Esto es un trade-off consciente:
 * - Pro: No necesitamos verificar el JWT en el Edge (rapido, sin dependencias)
 * - Contra: Un token expirado podria pasar el middleware pero fallar en el API call
 * - Solucion: El frontend maneja el 401 del API redirigiendo a /login
 */
export function middleware(request: NextRequest) {
  const accessToken = request.cookies.get('accessToken')?.value;
  const { pathname } = request.nextUrl;

  // Rutas publicas (auth)
  const isAuthRoute = pathname === '/login' || pathname === '/register';

  // Rutas protegidas (dashboard)
  const isDashboardRoute = pathname.startsWith('/dashboard');

  // No autenticado intentando acceder al dashboard -> login
  if (!accessToken && isDashboardRoute) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  // Autenticado intentando acceder a login/register -> dashboard
  if (accessToken && isAuthRoute) {
    const dashboardUrl = new URL('/dashboard', request.url);
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}

// Configurar en que rutas se ejecuta el middleware
// (excluimos API routes, archivos estaticos, imagenes, etc.)
export const config = {
  matcher: ['/dashboard/:path*', '/login', '/register'],
};
