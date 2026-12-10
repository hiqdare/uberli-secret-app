import { after, NextResponse } from 'next/server';
import { clientIp, createRateLimiter } from '@/lib/rateLimit';
import { markRetrieved, takeSecret, wasRetrieved } from '@/lib/secretStore';

export const dynamic = 'force-dynamic';

const readLimiter = createRateLimiter({ limit: 60, windowMs: 60_000 });

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const rate = readLimiter(clientIp(request.headers));
  const rateHeaders = {
    'RateLimit-Limit': String(rate.limit),
    'RateLimit-Remaining': String(rate.remaining),
    'RateLimit-Reset': String(rate.resetSeconds),
    'Cache-Control': 'no-store',
  };
  if (!rate.allowed) {
    return NextResponse.json(
      { error: 'Too many requests.' },
      { status: 429, headers: { ...rateHeaders, 'Retry-After': String(rate.resetSeconds) } },
    );
  }

  const { id } = await params;
  try {
    const value = await takeSecret(id);
    if (value === null) {
      after(async () => {
        const reason = (await wasRetrieved(id)) ? 'already_retrieved' : 'not_found_or_expired';
        console.info(`secret lookup: ${reason}`, { id });
      });
      return NextResponse.json({ error: 'Not found.' }, { status: 404, headers: rateHeaders });
    }
    after(() => markRetrieved(id).catch((err) => console.error('stats patch failed', err)));
    return NextResponse.json({ value }, { headers: rateHeaders });
  } catch (e) {
    console.error('cosmos read failed', e);
    return NextResponse.json({ error: 'read failed' }, { status: 500, headers: rateHeaders });
  }
}
