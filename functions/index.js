// worker/src/index.js
import { ask, health } from "./ai.js";

// Exact origins allowed to call the Worker (no trailing slashes).
const ORIGINS = [
  "https://nexmine-53de7.web.app",
  "https://nexmine-53de7.firebaseapp.com",
  "https://madinix-pg1y.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
];

// Also allow Vercel preview deployments for this project.
const VERCEL_PREVIEW = /^https:\/\/madinix-[a-z0-9-]+\.vercel\.app$/;

function isAllowed(origin) {
  if (!origin) return false;
  if (ORIGINS.includes(origin)) return true;
  if (VERCEL_PREVIEW.test(origin)) return true;
  return false;
}

const hits = new Map(); // per-IP limit: 20 questions a minute (best effort)

export default {
  async fetch(req, env) {
    // Make env available to ai.js (MODELS getters read globalThis.__ENV)
    globalThis.__ENV = env;

    const origin = req.headers.get("Origin") || "";
    const allowed = isAllowed(origin);

    const cors = {
      "Access-Control-Allow-Origin": allowed ? origin : ORIGINS[0],
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      Vary: "Origin",
    };

    const json = (o, s = 200) =>
      new Response(JSON.stringify(o), {
        status: s,
        headers: { ...cors, "Content-Type": "application/json" },
      });

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    const keys = {
      gemini: (env.GEMINI_API_KEY || "").trim(),
      openai: (env.OPENAI_API_KEY || "").trim(),
      cohere: (env.COHERE_API_KEY || "").trim(),
    };

    let path = "/";
    try {
      path = new URL(req.url).pathname;
    } catch {
      return json({ error: "Bad URL." }, 400);
    }

    // Health check (never crashes even if a provider fails)
    if (path === "/health") {
      try {
        return json(await health(keys));
      } catch (e) {
        console.error("health failed:", e);
        return json([{ provider: null, ok: false, error: String(e.message || e) }]);
      }
    }

    if (req.method !== "POST") return json({ error: "Use POST." }, 405);
    if (!allowed) return json({ error: "Not allowed." }, 403);

    // Per-IP rate limit
    const ip = req.headers.get("CF-Connecting-IP") || "x";
    const now = Date.now();
    const h = hits.get(ip) || { start: now, n: 0 };
    if (now - h.start > 60000) {
      h.start = now;
      h.n = 0;
    }
    if (++h.n > 20) {
      return json({ error: "Too many questions. Please wait a minute." }, 429);
    }
    hits.set(ip, h);
    if (hits.size > 5000) hits.clear();

    // Parse body
    let d;
    try {
      d = await req.json();
    } catch {
      return json({ error: "Bad request." }, 400);
    }

    // Accept both `message` and `question`
    const message = String(d.message ?? d.question ?? "").trim();
    if (!message || message.length > 2000) {
      return json({ error: "Write between 1 and 2000 characters." }, 400);
    }

    const history = (Array.isArray(d.history) ? d.history : [])
      .slice(-10)
      .filter(
        (t) =>
          t &&
          ["user", "assistant"].includes(t.role) &&
          typeof t.content === "string"
      )
      .map((t) => ({ role: t.role, content: t.content.slice(0, 4000) }));

    const portal = d.portal || d.role;
    const audience = portal === "researcher" ? "researcher" : "miner";
    const language = ["en", "sw", "luo"].includes(d.language)
      ? d.language
      : "en";

    try {
      const r = await ask({
        history,
        question: message,
        audience,
        language,
        keys,
      });

      return json({
        ...r,
        notice: "AI-generated guidance. Not legal or engineering advice.",
      });
    } catch (e) {
      console.error("ask failed:", e);
      return json(
        { error: "The assistant is temporarily unavailable. Please try again." },
        500
      );
    }
  },
};