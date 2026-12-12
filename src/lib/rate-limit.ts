export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAtMs: number;
}

interface BucketEntry {
  timestamps: number[];
}

const store = new Map<string, BucketEntry>();
const MAX_STORE_SIZE = 10_000;

function getConfig() {
  const maxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? "60");
  const windowMs = Number(process.env.RATE_LIMIT_WINDOW_MS ?? "60000");
  return {
    limit: Number.isFinite(maxRequests) && maxRequests > 0 ? maxRequests : 60,
    windowMs: Number.isFinite(windowMs) && windowMs > 1000 ? windowMs : 60_000,
  };
}

export function getClientIdentifier(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "anonymous-local";
}

export function checkRateLimit(identifier: string, nowMs = Date.now()): RateLimitResult {
  const { limit, windowMs } = getConfig();
  const windowStart = nowMs - windowMs;

  if (store.size > MAX_STORE_SIZE) {
    for (const [key, entry] of store.entries()) {
      const fresh = entry.timestamps.filter((t) => t > windowStart);
      if (fresh.length === 0) {
        store.delete(key);
      } else {
        entry.timestamps = fresh;
      }
    }
  }

  const entry = store.get(identifier) ?? { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => t > windowStart);

  if (entry.timestamps.length >= limit) {
    const oldest = entry.timestamps[0] ?? nowMs;
    store.set(identifier, entry);
    return {
      allowed: false,
      limit,
      remaining: 0,
      resetAtMs: oldest + windowMs,
    };
  }

  entry.timestamps.push(nowMs);
  store.set(identifier, entry);

  return {
    allowed: true,
    limit,
    remaining: Math.max(0, limit - entry.timestamps.length),
    resetAtMs: (entry.timestamps[0] ?? nowMs) + windowMs,
  };
}

export function rateLimitHeaders(result: RateLimitResult): Record<string, string> {
  const resetSeconds = Math.ceil(result.resetAtMs / 1000);
  const retryAfterSeconds = Math.max(1, Math.ceil((result.resetAtMs - Date.now()) / 1000));
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(resetSeconds),
    ...(result.allowed ? {} : { "Retry-After": String(retryAfterSeconds) }),
  };
}

export function resetRateLimitStoreForTests(): void {
  store.clear();
}
