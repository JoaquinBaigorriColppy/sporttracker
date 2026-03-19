import { NextRequest, NextResponse } from 'next/server';

/**
 * API Route: POST /api/import/excel
 *
 * Proxy especifico para file upload.
 * El proxy catch-all no funciona con FormData/multipart porque
 * agrega Content-Type: application/json. Este proxy reenvía
 * el FormData tal cual al backend.
 */

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

export async function POST(request: NextRequest) {
  const accessToken = request.cookies.get('accessToken')?.value;

  if (!accessToken) {
    return NextResponse.json({ message: 'No autorizado' }, { status: 401 });
  }

  try {
    // Leer el FormData del request original
    const formData = await request.formData();

    // Reenviar al backend
    const backendRes = await fetch(`${BACKEND_URL}/api/import/excel`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        // NO agregar Content-Type: fetch lo agrega automaticamente con boundary
      },
      body: formData,
    });

    const data = await backendRes.text();

    return new NextResponse(data, {
      status: backendRes.status,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Import proxy error:', error);
    return NextResponse.json(
      { message: 'Error al procesar el archivo' },
      { status: 500 },
    );
  }
}
