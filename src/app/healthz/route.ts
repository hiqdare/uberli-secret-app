export const dynamic = 'force-dynamic';

/** Health check without database access, for Azure App Service. */
export function GET() {
  return new Response('ok', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
