import type { ConsultRequestBody, ConsultResponsePayload } from "./aiConsult";

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const MAX_REQUESTS_PER_WINDOW = 6;
const MAX_TRACKED_IPS = 500;

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_CACHE_ENTRIES = 100;

const ipBuckets = new Map<string, number[]>();
const responseCache = new Map<string, { expiresAt: number; payload: ConsultResponsePayload }>();

export function checkAiRateLimit(
  clientIp: string,
  now = Date.now(),
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const key = clientIp.trim() || "anonymous";
  const cutoff = now - WINDOW_MS;
  const recent = (ipBuckets.get(key) ?? []).filter((ts) => ts > cutoff);

  if (recent.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(15, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    ipBuckets.set(key, recent);
    return { allowed: false, retryAfterSec };
  }

  recent.push(now);
  ipBuckets.set(key, recent);

  // Evict oldest tracked IPs if map grows large
  if (ipBuckets.size > MAX_TRACKED_IPS) {
    for (const [k, stamps] of ipBuckets.entries()) {
      const alive = stamps.filter((ts) => ts > cutoff);
      if (alive.length === 0) ipBuckets.delete(k);
      if (ipBuckets.size <= MAX_TRACKED_IPS) break;
    }
  }

  return { allowed: true };
}

export function buildConsultCacheKey(body: ConsultRequestBody): string | null {
  // Never cache requests with attached photos so each image is analyzed fresh
  if (body.photos && body.photos.length > 0) return null;
  return JSON.stringify({
    c: body.cityLabel,
    d: body.districtLabel ?? "",
    h: body.houseTypeLabel,
    a: body.areaM2,
    w: body.wcCount,
    f: body.floorCount ?? "",
    y: body.yearBuilt ?? "",
    ac: body.accessLabel,
    p: body.purposeLabel ?? "",
    b: body.budgetLabel ?? "",
    t: body.timelineLabel ?? "",
    ds: body.dealStageLabel ?? "",
    lo: body.rangeP25Trieu,
    hi: body.rangeP75Trieu,
    it: body.selectedItems,
    sk: body.skippedItems ?? [],
    q: (body.userQuestion ?? "").toLowerCase(),
  });
}

export function getCachedConsult(
  cacheKey: string | null,
  now = Date.now(),
): ConsultResponsePayload | null {
  if (!cacheKey) return null;
  const hit = responseCache.get(cacheKey);
  if (!hit) return null;
  if (hit.expiresAt <= now) {
    responseCache.delete(cacheKey);
    return null;
  }
  return hit.payload;
}

export function setCachedConsult(
  cacheKey: string | null,
  payload: ConsultResponsePayload,
  now = Date.now(),
): void {
  if (!cacheKey) return;
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = responseCache.keys().next().value;
    if (firstKey) responseCache.delete(firstKey);
  }
  responseCache.set(cacheKey, {
    expiresAt: now + CACHE_TTL_MS,
    payload,
  });
}

export function resetAiGuardForTests(): void {
  ipBuckets.clear();
  responseCache.clear();
}
