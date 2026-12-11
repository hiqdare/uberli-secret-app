import { docsAllowed, docsHeaders, forbidden, readSpec } from '@/lib/docs';

export const dynamic = 'force-dynamic';

export function GET(request: Request) {
  if (!docsAllowed(request)) return forbidden();
  return Response.json(readSpec(), { headers: docsHeaders });
}
