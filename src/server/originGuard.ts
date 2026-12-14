export type OriginCheckInput = {
  requestHost: string;
  origin?: string | null;
  referer?: string | null;
  secFetchSite?: string | null;
  allowedOriginsEnv?: string;
  /** When true, requests lacking Origin, Referer, and Sec-Fetch-Site: same-origin are rejected. */
  requireSameOriginHeader?: boolean;
};

function normalizeHost(raw: string): string {
  return raw.trim().toLowerCase();
}

function extractHost(urlOrOrigin: string): string | null {
  try {
    const parsed = new URL(urlOrOrigin);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return normalizeHost(parsed.host);
  } catch {
    return null;
  }
}

function parseAllowedHosts(requestHost: string, allowedOriginsEnv?: string): Set<string> {
  const hosts = new Set<string>();
  if (requestHost.trim()) {
    hosts.add(normalizeHost(requestHost));
  }
  if (allowedOriginsEnv) {
    for (const part of allowedOriginsEnv.split(",")) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const fromUrl = extractHost(trimmed);
      if (fromUrl) {
        hosts.add(fromUrl);
      } else {
        hosts.add(normalizeHost(trimmed));
      }
    }
  }
  return hosts;
}

/**
 * Verifies that an API/proxy request originates from the app's own domain (or an explicit
 * ALLOWED_ORIGINS entry). Blocks cross-site abuse of the PostHog proxy and Gemini endpoint.
 */
export function isAllowedSameOrigin(input: OriginCheckInput): boolean {
  const secFetchSite = input.secFetchSite?.trim().toLowerCase() || "";
  if (secFetchSite === "cross-site") {
    return false;
  }

  const allowedHosts = parseAllowedHosts(input.requestHost, input.allowedOriginsEnv);
  if (allowedHosts.size === 0) return false;

  const origin = input.origin?.trim() || "";
  if (origin) {
    const originHost = extractHost(origin);
    return Boolean(originHost && allowedHosts.has(originHost));
  }

  const referer = input.referer?.trim() || "";
  if (referer) {
    const refererHost = extractHost(referer);
    return Boolean(refererHost && allowedHosts.has(refererHost));
  }

  if (secFetchSite === "same-origin") {
    return true;
  }

  return !input.requireSameOriginHeader;
}

const ALLOWED_POSTHOG_HOSTS = new Set([
  "us.i.posthog.com",
  "us-assets.i.posthog.com",
  "eu.i.posthog.com",
  "eu-assets.i.posthog.com",
]);

/**
 * Builds a strictly allowlisted PostHog upstream URL from a /api/ph/* sub-path,
 * rejecting path traversal or protocol-relative injection attempts.
 */
export function buildSafePosthogUpstreamUrl(
  subPath: string,
  search: string,
  posthogHost?: string,
): { url: string; isStatic: boolean } | null {
  const cleanPath = subPath || "/";
  if (
    !cleanPath.startsWith("/") ||
    cleanPath.startsWith("//") ||
    cleanPath.includes("..") ||
    cleanPath.includes("\\") ||
    cleanPath.includes("@")
  ) {
    return null;
  }

  const isEu = (posthogHost || "").toLowerCase().includes("eu.");
  const isStatic = cleanPath.startsWith("/static/");
  const upstreamHost = isStatic
    ? isEu
      ? "eu-assets.i.posthog.com"
      : "us-assets.i.posthog.com"
    : isEu
      ? "eu.i.posthog.com"
      : "us.i.posthog.com";

  if (!ALLOWED_POSTHOG_HOSTS.has(upstreamHost)) return null;

  try {
    const parsed = new URL(`${cleanPath}${search || ""}`, `https://${upstreamHost}`);
    if (parsed.protocol !== "https:" || parsed.hostname !== upstreamHost) {
      return null;
    }
    return { url: parsed.toString(), isStatic };
  } catch {
    return null;
  }
}
