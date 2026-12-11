// Browser client for the secret API, which now runs in the same Next.js app.

export async function storeSecret(encrypted: string): Promise<{ id: string }> {
  const res = await fetch('/api/secret', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ value: encrypted }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function readSecret(id: string): Promise<{ value: string }> {
  const res = await fetch(`/api/secret/${encodeURIComponent(id)}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
