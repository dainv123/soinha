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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/public-config", (_req, res) => {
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
    res.setHeader("Cache-Control", "public, max-age=300");
    res.json({ posthogKey, posthogHost });
  });

  app.post("/api/ai-consult", async (req, res) => {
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
