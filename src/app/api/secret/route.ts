import { NextResponse } from 'next/server';
import { ValidationError, createSecret, validateCreate } from '@/lib/secretStore';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'value required' }, { status: 400 });
  }
  try {
    const { value, ttl } = validateCreate((body ?? {}) as Record<string, unknown>);
    const id = await createSecret(value, ttl);
    return NextResponse.json({ id }, { status: 201 });
  } catch (e) {
    if (e instanceof ValidationError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    console.error('secret create failed', e);
    return NextResponse.json({ error: 'internal_error' }, { status: 500 });
  }
}
