// Fixed-window rate limit per client IP, kept in memory of the running instance.
// Same behaviour as the express-rate-limit memory store the former API used.

type Window = { start: number; count: number };

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const windows = new Map<string, Window>();

  return function hit(key: string, now = Date.now()) {
    let w = windows.get(key);
    if (!w || now - w.start >= windowMs) {
      w = { start: now, count: 0 };
      windows.set(key, w);
      if (windows.size > 10_000) {
        for (const [k, v] of windows) if (now - v.start >= windowMs) windows.delete(k);
      }
    }
    w.count += 1;
    const remaining = Math.max(0, limit - w.count);
    const resetSeconds = Math.ceil((w.start + windowMs - now) / 1000);
    return { allowed: w.count <= limit, limit, remaining, resetSeconds };
  };
}

/** Client IP behind Azure's front end: first entry of X-Forwarded-For, without the port. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = forwarded || headers.get('x-real-ip') || 'unknown';
  // Azure App Service appends the client port ("1.2.3.4:5678"); IPv6 stays as it is.
  return /^\d{1,3}(\.\d{1,3}){3}:\d+$/.test(ip) ? ip.replace(/:\d+$/, '') : ip;
}
