interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitBucket>();

// Periodically purge stale entries and cap total keys to prevent memory exhaustion
let lastSweep = Date.now();
const SWEEP_INTERVAL_MS = 5 * 60 * 1000;
const MAX_BUCKETS = 10_000;

function sweepExpired(now: number) {
  if (now - lastSweep < SWEEP_INTERVAL_MS && store.size < MAX_BUCKETS) return;
  lastSweep = now;
  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
  // If still above cap under distributed flood, evict oldest inserted keys
  if (store.size >= MAX_BUCKETS) {
    const excess = store.size - Math.floor(MAX_BUCKETS * 0.8);
    let removed = 0;
    for (const key of store.keys()) {
      store.delete(key);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Lightweight sliding-window rate limiter suitable for Next.js Route Handlers
 * and Server Actions. On persistent Node.js hosts (Hostinger Business / VPS),
 * this in-memory store persists cleanly across requests.
 */
export function checkRateLimit(
  identifier: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  sweepExpired(now);

  const existing = store.get(identifier);
  if (!existing || existing.resetAt <= now) {
    store.set(identifier, {
      count: 1,
      resetAt: now + windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSeconds: 0,
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  store.set(identifier, existing);

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
}

/**
 * Peeks at whether an identifier has already exhausted its window without
 * incrementing the counter (useful for failure-only lockout tracking).
 */
export function getRateLimitStatus(
  identifier: string,
  maxRequests: number
): RateLimitResult {
  const now = Date.now();
  const existing = store.get(identifier);
  if (!existing || existing.resetAt <= now) {
    return { allowed: true, remaining: maxRequests, retryAfterSeconds: 0 };
  }
  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSeconds: 0,
  };
}

/**
 * Clears a rate-limit bucket (e.g., resetting failed login count after a valid sign-in).
 */
export function clearRateLimit(identifier: string): void {
  store.delete(identifier);
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}
