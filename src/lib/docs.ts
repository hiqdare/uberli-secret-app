// API documentation (OpenAPI spec + Scalar UI), as the former API served it.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

const OPENAPI_PATH = path.join(process.cwd(), 'openapi.yaml');

export function readSpecYaml(): string | null {
  try {
    return readFileSync(OPENAPI_PATH, 'utf8');
  } catch (e) {
    console.error('Failed to load openapi.yaml:', e);
    return null;
  }
}

export function readSpec(): unknown {
  const text = readSpecYaml();
  return text
    ? YAML.parse(text)
    : { openapi: '3.0.0', info: { title: 'Uberli Secret API', version: '0.0.0' }, paths: {} };
}

/** Outside production open; in production only with DOCS_KEY as header X-Docs-Key or ?key=. */
export function docsAllowed(request: Request): boolean {
  if (process.env.NODE_ENV !== 'production') return true;
  const expected = process.env.DOCS_KEY;
  if (!expected) return false;
  const fromHeader = request.headers.get('x-docs-key');
  const fromQuery = new URL(request.url).searchParams.get('key');
  return fromHeader === expected || fromQuery === expected;
}

export const docsHeaders = {
  'X-Robots-Tag': 'noindex',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

export function forbidden(): Response {
  return new Response('Forbidden', { status: 403, headers: docsHeaders });
}
