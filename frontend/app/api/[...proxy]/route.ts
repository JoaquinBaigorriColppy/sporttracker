import { NextRequest, NextResponse } from 'next/server';

/**
 * API Proxy Catch-All
 *
 * Esta ruta captura TODOS los requests a /api/* que no matcheen con
 * las rutas especificas (/api/auth/login, /api/auth/register, etc.)
 * y los reenvía al backend NestJS con el JWT de la cookie.
 *
 * Ejemplos:
 *   GET  /api/races/calendar  -> GET  http://localhost:3001/api/races/calendar
 *   POST /api/races/history   -> POST http://localhost:3001/api/races/history
 *   GET  /api/stats/summary   -> GET  http://localhost:3001/api/stats/summary
 *
 * SEGURIDAD:
 * - Lee el accessToken de la cookie httpOnly (el frontend no lo ve)
 * - Lo agrega como header Authorization: Bearer <token> al backend
 * - Si no hay cookie, el backend responde 401
 */

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

async function proxyRequest(request: NextRequest) {
  const accessToken = request.cookies.get('accessToken')?.value;
  const url = new URL(request.url);

  // Construir la URL del backend manteniendo path y query params
  const backendPath = url.pathname; // /api/races/calendar
  const backendUrl = `${BACKEND_URL}${backendPath}${url.search}`;

  const headers: Record<string, string> = {};
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }

  // Solo agregar Content-Type si hay body
  const hasBody = ['POST', 'PUT', 'PATCH'].includes(request.method);
  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const body = hasBody ? await request.text() : undefined;

    const backendRes = await fetch(backendUrl, {
      method: request.method,
      headers,
      body,
    });

    // Si es 204 No Content, devolver sin body
    if (backendRes.status === 204) {
      return new NextResponse(null, { status: 204 });
    }

    const data = await backendRes.text();

    return new NextResponse(data, {
      status: backendRes.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { message: 'Error de conexion con el servidor' },
      { status: 502 },
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PATCH = proxyRequest;
export const PUT = proxyRequest;
export const DELETE = proxyRequest;
