import type { NextRequest } from 'next/server'

// Minimal fixed-window rate limiter kept in process memory.
//
// Good enough for a single Node server (local dev, one VM/container). If the
// app runs on several instances or serverless functions, each has its own
// memory, so swap this for a shared store (Redis/Upstash, or a DB table).

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()
let lastSweep = Date.now()

function sweep(now: number) {
  // Drop expired buckets at most once a minute so the map can't grow forever.
  if (now - lastSweep < 60_000) return
  lastSweep = now
  for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key)
}

/** Has `key` already used up `limit` hits in the current window? (Does not count a hit.) */
export function isLimited(key: string, limit: number): { limited: boolean; retryAfterSec: number } {
  const now = Date.now()
  sweep(now)
  const b = buckets.get(key)
  if (!b || b.resetAt <= now) return { limited: false, retryAfterSec: 0 }
  return { limited: b.count >= limit, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) }
}

/** Count one hit against `key` within a window of `windowMs`. */
export function hit(key: string, windowMs: number) {
  const now = Date.now()
  const b = buckets.get(key)
  if (!b || b.resetAt <= now) buckets.set(key, { count: 1, resetAt: now + windowMs })
  else b.count++
}

/** Clear a key (e.g. after a successful login). */
export function reset(key: string) {
  buckets.delete(key)
}

/** Best-effort client IP. Only trustworthy behind a proxy that sets these headers. */
export function clientIp(req: NextRequest): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  )
}
