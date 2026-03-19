import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: POST /api/auth/register
 *
 * Proxy de registro. Reenvía los datos al backend NestJS.
 * No setea cookies (el usuario debe iniciar sesion despues de registrarse).
 */

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

export async function POST(request: NextRequest) {
  try {
    // Leer el body como texto primero para evitar errores de parsing
    const rawBody = await request.text();
    const body = JSON.parse(rawBody);

    const backendRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const data = await backendRes.json();

    if (!backendRes.ok) {
      return NextResponse.json(
        { message: data.message || 'Error al registrar' },
        { status: backendRes.status },
      );
    }

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    console.error('Register proxy error:', error);
    return NextResponse.json(
      { message: 'Error de conexion con el servidor' },
      { status: 500 },
    );
  }
}
