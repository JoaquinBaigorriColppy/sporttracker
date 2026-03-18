import { NextResponse } from 'next/server';

/**
 * API Route: POST /api/auth/logout
 *
 * Elimina las cookies de sesion.
 * No necesita llamar al backend porque JWT es stateless
 * (no hay sesion en el servidor que invalidar).
 *
 * En una implementacion mas avanzada, se podria mantener una
 * "blacklist" de tokens revocados en Redis, pero para nuestro
 * caso el token simplemente expira en 15 minutos.
 */
export async function POST() {
  const response = NextResponse.json({ message: 'Sesion cerrada' });

  // Eliminar cookies seteando maxAge a 0
  response.cookies.set('accessToken', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  response.cookies.set('refreshToken', '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });

  return response;
}
