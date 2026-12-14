import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import {
  generateConsultation,
  mapAiError,
  validateConsultRequest,
} from "./src/server/aiConsult";
import { buildConsultCacheKey, checkAiRateLimit, getCachedConsult } from "./src/server/aiGuard";
import { buildSafePosthogUpstreamUrl, isAllowedSameOrigin } from "./src/server/originGuard";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

function getClientIp(req: express.Request): string {
  const cf = req.headers["cf-connecting-ip"];
  if (typeof cf === "string" && cf.trim()) return cf.trim();
  const xff = req.headers["x-forwarded-for"];
  if (typeof xff === "string" && xff.trim()) return xff.split(",")[0].trim();
  return req.ip || "local";
}

function checkExpressSameOrigin(req: express.Request, requireHeader: boolean): boolean {
  const xfHost = req.headers["x-forwarded-host"];
  const host =
    (typeof xfHost === "string" && xfHost.split(",")[0].trim()) ||
    (typeof req.headers.host === "string" ? req.headers.host : "");
  return isAllowedSameOrigin({
    requestHost: host,
    origin: typeof req.headers.origin === "string" ? req.headers.origin : null,
    referer: typeof req.headers.referer === "string" ? req.headers.referer : null,
    secFetchSite:
      typeof req.headers["sec-fetch-site"] === "string" ? req.headers["sec-fetch-site"] : null,
    allowedOriginsEnv: process.env.ALLOWED_ORIGINS,
    requireSameOriginHeader: requireHeader,
  });
}

async function startServer() {
  const app = express();

  // First-party PostHog reverse proxy (placed before express.json so compressed/text payloads pass through intact)
  app.use("/api/ph", express.raw({ type: "*/*", limit: "2mb" }), async (req, res) => {
    if (!checkExpressSameOrigin(req, IS_PROD)) {
      res.status(403).json({ error: "Nguồn truy cập không hợp lệ." });
      return;
    }
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    const posthogHost = (
      process.env.POSTHOG_HOST ||
      process.env.VITE_POSTHOG_HOST ||
      "https://us.i.posthog.com"
    ).trim();
    const rawUrl = req.url || "/";
    const qIdx = rawUrl.indexOf("?");
    const subPath = qIdx >= 0 ? rawUrl.slice(0, qIdx) : rawUrl;
    const search = qIdx >= 0 ? rawUrl.slice(qIdx) : "";
    const upstream = buildSafePosthogUpstreamUrl(subPath, search, posthogHost);
    if (!upstream) {
      res.status(400).json({ error: "Đường dẫn không hợp lệ." });
      return;
    }

    try {
      const fwdHeaders: Record<string, string> = {};
      for (const name of ["content-type", "content-encoding", "accept", "user-agent"]) {
        const val = req.headers[name];
        if (typeof val === "string" && val) fwdHeaders[name] = val;
      }

      const hasBody = req.method !== "GET" && req.method !== "HEAD";
      const bodyBuf = hasBody && Buffer.isBuffer(req.body) ? req.body : undefined;
      const upstreamRes = await fetch(upstream.url, {
        method: req.method,
        headers: fwdHeaders,
        body: bodyBuf ? new Uint8Array(bodyBuf) : undefined,
      });

      const ct = upstreamRes.headers.get("content-type");
      if (ct) res.setHeader("Content-Type", ct);
      res.setHeader("Cache-Control", upstream.isStatic ? "public, max-age=86400" : "no-store");
      const out = Buffer.from(await upstreamRes.arrayBuffer());
      res.status(upstreamRes.status).send(out);
    } catch {
      res.status(502).json({ error: "Analytics proxy error" });
    }
  });

  app.use(express.json({ limit: "2mb" }));

  app.get("/api/public-config", (req, res) => {
    if (!checkExpressSameOrigin(req, IS_PROD)) {
      res.status(403).json({ error: "Nguồn truy cập không hợp lệ." });
      return;
    }
    const posthogKey = (
      process.env.POSTHOG_KEY ||
      process.env.VITE_POSTHOG_KEY ||
      ""
    ).trim();
    const posthogHost = (
      process.env.POSTHOG_HOST ||
      process.env.VITE_POSTHOG_HOST ||
      "https://us.i.posthog.com"
    ).trim();
    res.setHeader("Cache-Control", "no-store");
    res.json({ posthogKey, posthogHost });
  });

  app.post("/api/ai-consult", async (req, res) => {
    if (!checkExpressSameOrigin(req, IS_PROD)) {
      res.status(403).json({ error: "Nguồn truy cập không hợp lệ." });
      return;
    }
    const validated = validateConsultRequest(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    // Serve identical recent checklist requests from cache without consuming rate limit or API quota
    const cacheKey = buildConsultCacheKey(validated.data);
    const cached = getCachedConsult(cacheKey);
    if (cached) {
      res.json({ advice: cached, cached: true });
      return;
    }

    const limit = checkAiRateLimit(getClientIp(req));
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      res.status(429).json({
        error: `Bạn đã gửi khá nhiều lượt phân tích AI liên tiếp. Vui lòng thử lại sau khoảng ${Math.ceil(limit.retryAfterSec / 60)} phút.`,
      });
      return;
    }

    try {
      const { advice, cached: wasCached } = await generateConsultation(
        validated.data,
        process.env.GEMINI_API_KEY,
        process.env.GEMINI_MODEL,
      );
      res.json({ advice, cached: wasCached });
    } catch (err) {
      console.error("[/api/ai-consult] error:", err);
      const mapped = mapAiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
