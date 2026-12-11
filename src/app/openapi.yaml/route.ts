import { docsAllowed, docsHeaders, forbidden, readSpecYaml } from '@/lib/docs';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  if (!docsAllowed(request)) return forbidden();
  const text = readSpecYaml();
  if (!text) return new Response('openapi.yaml not found', { status: 500, headers: docsHeaders });
  return new Response(text, {
    headers: { ...docsHeaders, 'Content-Type': 'text/yaml; charset=utf-8' },
  });
}
