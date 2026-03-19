import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: POST /api/auth/login
 *
 * PROXY DE AUTENTICACION
 *
 * Esta ruta actua como intermediaria entre el frontend y el backend NestJS.
 * El flujo es:
 * 1. El formulario de login envia email + password a esta ruta (mismo dominio)
 * 2. Esta ruta reenvía la peticion al backend NestJS
 * 3. El backend responde con accessToken + refreshToken
 * 4. Esta ruta guarda los tokens en cookies httpOnly y responde al frontend
 *
 * POR QUE ESTE PROXY?
 * - Las cookies httpOnly NO pueden ser leidas por JavaScript (proteccion XSS)
 * - Al estar en el mismo dominio que el frontend, no hay problemas de CORS
 * - El frontend nunca ve ni almacena el token directamente
 * - Si un atacante inyecta JS en la pagina, no puede robar el token
 *
 * SEGURIDAD DE LAS COOKIES:
 * - httpOnly: true  -> JS no puede leer la cookie (anti XSS)
 * - secure: true    -> Solo se envia por HTTPS (en produccion)
 * - sameSite: 'lax' -> No se envia en requests cross-site (anti CSRF)
 * - path: '/'       -> Disponible en toda la app
 * - maxAge          -> Expira automaticamente
 */

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

export async function POST(request: NextRequest) {
  try {
    const rawBody = await request.text();
    const body = JSON.parse(rawBody);

    const backendRes = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await backendRes.json();

    if (!backendRes.ok) {
      return NextResponse.json(
        { message: data.message || 'Credenciales incorrectas' },
        { status: backendRes.status },
      );
    }

    // Crear respuesta con cookies httpOnly
    const response = NextResponse.json({
      user: data.user,
    });

    // Access token - expira en 15 minutos
    response.cookies.set('accessToken', data.accessToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 15 * 60, // 15 minutos en segundos
    });

    // Refresh token - expira en 7 dias
    response.cookies.set('refreshToken', data.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60, // 7 dias en segundos
    });

    return response;
  } catch (error) {
    console.error('Login proxy error:', error);
    return NextResponse.json(
      { message: 'Error de conexion con el servidor' },
      { status: 500 },
    );
  }
}
