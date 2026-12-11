import { beforeEach, describe, expect, test, vi } from 'vitest';

// In-memory stand-in for the two Cosmos containers.
type Doc = Record<string, unknown> & { id: string };
function fakeContainer() {
  const docs = new Map<string, Doc>();
  return {
    docs,
    items: {
      create: async (doc: Doc) => {
        if (docs.has(doc.id)) throw Object.assign(new Error('conflict'), { code: 409 });
        docs.set(doc.id, { ...doc });
      },
      upsert: async (doc: Doc) => void docs.set(doc.id, { ...doc }),
    },
    item: (id: string) => ({
      // The Cosmos SDK resolves a missing item with resource undefined instead of throwing.
      read: async () => ({ resource: docs.get(id) }),
      delete: async () => {
        if (!docs.delete(id)) throw Object.assign(new Error('not found'), { code: 404 });
      },
      patch: async (ops: { path: string; value: unknown }[]) => {
        const doc = docs.get(id);
        if (!doc) throw Object.assign(new Error('not found'), { code: 404 });
        for (const op of ops) doc[op.path.slice(1)] = op.value;
      },
    }),
  };
}

const store = { secrets: fakeContainer(), stats: fakeContainer() };
vi.mock('@/lib/cosmos', () => ({ getContainers: async () => store }));

// `after` needs a live request scope; collect the callbacks and run them on demand.
const afterQueue: (() => unknown)[] = [];
vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/server')>()),
  after: (fn: () => unknown) => void afterQueue.push(fn),
}));

const { POST } = await import('../src/app/api/secret/route');
const { GET } = await import('../src/app/api/secret/[id]/route');

function post(body: unknown) {
  return POST(
    new Request('http://test/api/secret', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );
}
function get(id: string, ip = '10.0.0.1') {
  return GET(
    new Request(`http://test/api/secret/${id}`, { headers: { 'x-forwarded-for': ip } }),
    { params: Promise.resolve({ id }) },
  );
}
async function flushAfter() {
  while (afterQueue.length) await afterQueue.shift()!();
}

beforeEach(() => {
  store.secrets.docs.clear();
  store.stats.docs.clear();
  afterQueue.length = 0;
});

describe('POST /api/secret', () => {
  test('rejects a missing value with 400', async () => {
    expect((await post({})).status).toBe(400);
    expect((await post('not json')).status).toBe(400);
  });

  test('rejects an oversized value with 400', async () => {
    expect((await post({ value: 'x'.repeat(16_385) })).status).toBe(400);
  });

  test('stores the secret and its stats, TTL at least 60 s', async () => {
    const res = await post({ value: 'ENC::abc', ttlSeconds: 5 });
    expect(res.status).toBe(201);
    const { id } = await res.json();
    expect(store.secrets.docs.get(id)).toMatchObject({ value: 'ENC::abc', ttl: 60 });
    expect(store.stats.docs.get(id)).toMatchObject({ retrievedAt: null });
  });
});

describe('GET /api/secret/:id', () => {
  test('returns the value once, then 404', async () => {
    const { id } = await (await post({ value: 'ENC::once' })).json();

    const first = await get(id);
    expect(first.status).toBe(200);
    expect(await first.json()).toEqual({ value: 'ENC::once' });
    expect(store.secrets.docs.has(id)).toBe(false);

    await flushAfter();
    expect(store.stats.docs.get(id)?.retrievedAt).toEqual(expect.any(Number));

    expect((await get(id)).status).toBe(404);
  });

  test('two simultaneous reads: only one gets the value', async () => {
    const { id } = await (await post({ value: 'ENC::race' })).json();
    const results = await Promise.all([get(id, '10.0.0.2'), get(id, '10.0.0.3')]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 404]);
  });

  test('unknown id gives 404', async () => {
    expect((await get('does-not-exist')).status).toBe(404);
  });

  test('more than 60 reads per minute from one IP get 429', async () => {
    let last: Response | undefined;
    for (let i = 0; i < 61; i++) last = await get('missing', '10.9.9.9');
    expect(last!.status).toBe(429);
    expect(last!.headers.get('Retry-After')).not.toBeNull();
    expect((await get('missing', '10.9.9.8')).status).toBe(404);
  });
});
