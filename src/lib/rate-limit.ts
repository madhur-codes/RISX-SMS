interface RateLimitEntry {
  timestamps: number[];
}

const store = new Map<string, RateLimitEntry>();
let lastCleanupAt = Date.now();

function pruneStaleEntries(now: number, maxWindowMs: number) {
  if (now - lastCleanupAt < 60_000) return;
  lastCleanupAt = now;
  for (const [key, entry] of store.entries()) {
    const active = entry.timestamps.filter((ts) => now - ts < maxWindowMs);
    if (active.length === 0) {
      store.delete(key);
    } else {
      entry.timestamps = active;
    }
  }
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp || "unknown";
}

export function checkSlidingWindowLimit(
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  pruneStaleEntries(now, windowMs);

  const entry = store.get(key);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  const active = entry.timestamps.filter((ts) => now - ts < windowMs);
  entry.timestamps = active;

  if (active.length === 0) {
    store.delete(key);
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (active.length >= limit) {
    const oldest = active[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordSlidingWindowHit(key: string, windowMs: number) {
  const now = Date.now();
  const entry = store.get(key);
  if (!entry) {
    store.set(key, { timestamps: [now] });
    return;
  }
  entry.timestamps = entry.timestamps.filter((ts) => now - ts < windowMs);
  entry.timestamps.push(now);
}

export function clearSlidingWindowLimit(key: string) {
  store.delete(key);
}
