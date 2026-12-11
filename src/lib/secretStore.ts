// Store and one-time read of secrets. Values arrive already encrypted in the browser;
// the server never sees the key (it lives in the URL fragment).
import { randomUUID } from 'node:crypto';
import { getContainers } from './cosmos';

/** Minimum lifetime Cosmos accepts for an explicit TTL, as in the former API. */
export const MIN_TTL_SECONDS = 60;
/** Upper bound for the encrypted value; 1000 plaintext characters stay far below it. */
export const MAX_VALUE_LENGTH = 16_384;

export type CreateInput = { value?: unknown; ttlSeconds?: unknown };

export class ValidationError extends Error {}

export function validateCreate(body: CreateInput): { value: string; ttl?: number } {
  if (typeof body.value !== 'string' || body.value.length === 0) {
    throw new ValidationError('value required');
  }
  if (body.value.length > MAX_VALUE_LENGTH) throw new ValidationError('value too long');
  const ttl =
    typeof body.ttlSeconds === 'number' && Number.isFinite(body.ttlSeconds)
      ? Math.max(MIN_TTL_SECONDS, Math.floor(body.ttlSeconds))
      : undefined;
  return { value: body.value, ttl };
}

export async function createSecret(value: string, ttl?: number): Promise<string> {
  const id = randomUUID();
  const now = Date.now();
  const secretDoc = { id, value, createdAt: now, ...(ttl ? { ttl } : {}) };
  const statsDoc = {
    id,
    createdAt: now,
    expiresAt: ttl ? now + ttl * 1000 : null,
    retrievedAt: null,
    metaCreate: null,
    metaRead: null,
  };
  const { secrets, stats } = await getContainers();
  await Promise.all([secrets.items.create(secretDoc), stats.items.upsert(statsDoc)]);
  return id;
}

function isNotFound(e: unknown): boolean {
  return typeof e === 'object' && e !== null && (e as { code?: unknown }).code === 404;
}

/**
 * Reads a secret and deletes it before returning it. If two requests race for the same
 * secret, only the one whose delete succeeds gets the value; the other sees "not found".
 */
export async function takeSecret(id: string): Promise<string | null> {
  const { secrets } = await getContainers();
  let doc: { value?: string } | undefined;
  try {
    ({ resource: doc } = await secrets.item(id, id).read<{ value?: string }>());
  } catch (e) {
    if (isNotFound(e)) return null;
    throw e;
  }
  if (!doc?.value) return null;
  try {
    await secrets.item(id, id).delete();
  } catch (e) {
    if (isNotFound(e)) return null; // someone else retrieved it in the meantime
    throw e;
  }
  return doc.value;
}

export async function markRetrieved(id: string): Promise<void> {
  const { stats } = await getContainers();
  await stats.item(id, id).patch([{ op: 'add', path: '/retrievedAt', value: Date.now() }]);
}

export async function wasRetrieved(id: string): Promise<boolean> {
  const { stats } = await getContainers();
  try {
    const { resource } = await stats.item(id, id).read<{ retrievedAt?: number | null }>();
    return Boolean(resource?.retrievedAt);
  } catch {
    return false;
  }
}
