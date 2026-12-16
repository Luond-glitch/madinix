// worker/src/index.js
import { ask, health } from "./ai.js";

// Only these websites may call the Worker. Add your own domain if you use another.
const ORIGINS = [
  "https://nexmine-53de7.web.app",
  "https://nexmine-53de7.firebaseapp.com",
  "https://madinix-pg1y.vercel.app",
  "http://localhost:5173",
  "http://localhost:3000",
];

const hits = new Map(); // simple per-IP limit: 20 questions a minute (best effort)

export default {
  async fetch(req, env) {
    // Make env available to ai.js
    globalThis.__ENV = env;

    const origin = req.headers.get("Origin") || "";
    const allowed = ORIGINS.includes(origin);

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

    // Preflight
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }

    // Collect API keys from env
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

    // Health endpoint — safe even if one provider fails
    if (path === "/health") {
      try {
        const h = await health(keys);
        return json(h);
      } catch (e) {
        console.error("health failed:", e);
        return json([{ provider: null, ok: false, error: String(e.message || e) }]);
      }
    }

    if (req.method !== "POST") {
      return json({ error: "Use POST." }, 405);
    }
    if (!allowed) {
      return json({ error: "Not allowed." }, 403);
    }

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

    // Parse JSON body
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

    // Optional context if the frontend sends it (ai.js also computes its own via rag.js)
    const context = Array.isArray(d.context)
      ? d.context.slice(0, 8).map((c) => ({
          title: String(c.title || "").slice(0, 200),
          body: String(c.body || "").slice(0, 800),
          url: String(c.url || ""),
          text: String(c.text || "").slice(0, 1200),
        }))
      : undefined;

    const portal = d.portal || d.role;
    const audience = portal === "researcher" ? "researcher" : "miner";
    const language = ["en", "sw", "luo"].includes(d.language) ? d.language : "en";

    try {
      const r = await ask({
        history,
        question: message,
        audience,
        language,
        keys,
        context,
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