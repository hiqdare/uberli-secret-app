// CORS for the API. The app itself calls /api on its own origin and needs none of this; other
// origins (e.g. the old Static Web App during the switch) must be listed in CORS_ORIGINS.
import { NextResponse, type NextRequest } from 'next/server';
import { corsHeaders, isAllowedOrigin } from '@/lib/cors';

export function proxy(request: NextRequest) {
  const origin = request.headers.get('origin');
  const allowedOrigins = process.env.CORS_ORIGINS;
  // Compare hosts only: behind Azure's front end the app itself sees http, the browser https.
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  const sameOrigin = origin !== null && host !== null && hostOf(origin) === host;

  if (origin && !sameOrigin && !isAllowedOrigin(origin, allowedOrigins)) {
    return NextResponse.json({ error: 'CORS not allowed' }, { status: 403 });
  }

  const headers = origin && !sameOrigin ? corsHeaders(origin) : {};
  if (request.method === 'OPTIONS') return new NextResponse(null, { status: 204, headers });

  const response = NextResponse.next();
  for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
  return response;
}

function hostOf(origin: string): string | null {
  try {
    return new URL(origin).host;
  } catch {
    return null;
  }
}

export const config = { matcher: '/api/:path*' };
