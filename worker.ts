import {
  generateConsultation,
  mapAiError,
  validateConsultRequest,
} from "./src/server/aiConsult";
import { buildConsultCacheKey, checkAiRateLimit, getCachedConsult } from "./src/server/aiGuard";
import { buildSafePosthogUpstreamUrl, isAllowedSameOrigin } from "./src/server/originGuard";

interface WorkerEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  POSTHOG_KEY?: string;
  POSTHOG_HOST?: string;
  ALLOWED_ORIGINS?: string;
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function getWorkerClientIp(request: Request): string {
  const cfIp = request.headers.get("CF-Connecting-IP");
  if (cfIp?.trim()) return cfIp.trim();
  const xff = request.headers.get("X-Forwarded-For");
  if (xff?.trim()) return xff.split(",")[0].trim();
  return "worker-client";
}

function checkWorkerSameOrigin(
  request: Request,
  url: URL,
  env: WorkerEnv,
  requireSameOriginHeader: boolean,
): boolean {
  const requestHost =
    request.headers.get("X-Forwarded-Host") || request.headers.get("Host") || url.host;
  return isAllowedSameOrigin({
    requestHost,
    origin: request.headers.get("Origin"),
    referer: request.headers.get("Referer"),
    secFetchSite: request.headers.get("Sec-Fetch-Site"),
    allowedOriginsEnv: env.ALLOWED_ORIGINS,
    requireSameOriginHeader,
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/public-config") {
      if (request.method !== "GET") {
        return jsonResponse({ error: "Chỉ hỗ trợ phương thức GET." }, 405);
      }
      if (!checkWorkerSameOrigin(request, url, env, true)) {
        return jsonResponse({ error: "Nguồn truy cập không hợp lệ." }, 403);
      }
      const posthogKey = (env.POSTHOG_KEY || "").trim();
      const posthogHost = (env.POSTHOG_HOST || "https://us.i.posthog.com").trim();
      return jsonResponse({ posthogKey, posthogHost }, 200, { "Cache-Control": "no-store" });
    }

    if (url.pathname === "/api/ph" || url.pathname.startsWith("/api/ph/")) {
      if (!checkWorkerSameOrigin(request, url, env, true)) {
        return jsonResponse({ error: "Nguồn truy cập không hợp lệ." }, 403);
      }
      if (request.method === "OPTIONS") {
        return new Response(null, { status: 204 });
      }
      const subPath = url.pathname.slice("/api/ph".length) || "/";
      const upstream = buildSafePosthogUpstreamUrl(subPath, url.search, env.POSTHOG_HOST);
      if (!upstream) {
        return jsonResponse({ error: "Đường dẫn không hợp lệ." }, 400);
      }

      const fwdHeaders = new Headers();
      for (const name of ["content-type", "content-encoding", "accept", "user-agent"]) {
        const val = request.headers.get(name);
        if (val) fwdHeaders.set(name, val);
      }

      const upstreamRes = await fetch(upstream.url, {
        method: request.method,
        headers: fwdHeaders,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : request.body,
      });

      const resHeaders = new Headers();
      const ct = upstreamRes.headers.get("content-type");
      if (ct) resHeaders.set("content-type", ct);
      resHeaders.set("cache-control", upstream.isStatic ? "public, max-age=86400" : "no-store");

      return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        headers: resHeaders,
      });
    }

    if (url.pathname === "/api/ai-consult") {
      if (request.method !== "POST") {
        return jsonResponse({ error: "Chỉ hỗ trợ phương thức POST." }, 405);
      }
      if (!checkWorkerSameOrigin(request, url, env, true)) {
        return jsonResponse({ error: "Nguồn truy cập không hợp lệ." }, 403);
      }

      let rawBody: unknown;
      try {
        rawBody = await request.json();
      } catch {
        return jsonResponse({ error: "Dữ liệu JSON không hợp lệ." }, 400);
      }

      const validated = validateConsultRequest(rawBody);
      if (!validated.ok) {
        return jsonResponse({ error: validated.error }, 400);
      }

      // Check cache before rate-limit so repeated views of identical checklists are free
      const cacheKey = buildConsultCacheKey(validated.data);
      const cached = getCachedConsult(cacheKey);
      if (cached) {
        return jsonResponse({ advice: cached, cached: true }, 200);
      }

      const limit = checkAiRateLimit(getWorkerClientIp(request));
      if (!limit.allowed) {
        return jsonResponse(
          {
            error: `Bạn đã gửi khá nhiều lượt phân tích AI liên tiếp. Vui lòng thử lại sau khoảng ${Math.ceil(limit.retryAfterSec / 60)} phút.`,
          },
          429,
          { "Retry-After": String(limit.retryAfterSec) },
        );
      }

      try {
        const { advice, cached: wasCached } = await generateConsultation(
          validated.data,
          env.GEMINI_API_KEY,
          env.GEMINI_MODEL,
        );
        return jsonResponse({ advice, cached: wasCached }, 200);
      } catch (err) {
        console.error("[worker /api/ai-consult] error:", err);
        const mapped = mapAiError(err);
        return jsonResponse({ error: mapped.error }, mapped.status);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
