import {
  generateConsultation,
  mapAiError,
  validateConsultRequest,
} from "./src/server/aiConsult";

interface WorkerEnv {
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === "/api/ai-consult") {
      if (request.method !== "POST") {
        return jsonResponse({ error: "Chỉ hỗ trợ phương thức POST." }, 405);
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

      try {
        const advice = await generateConsultation(
          validated.data,
          env.GEMINI_API_KEY,
          env.GEMINI_MODEL,
        );
        return jsonResponse({ advice }, 200);
      } catch (err) {
        console.error("[worker /api/ai-consult] error:", err);
        const mapped = mapAiError(err);
        return jsonResponse({ error: mapped.error }, mapped.status);
      }
    }

    return env.ASSETS.fetch(request);
  },
};
