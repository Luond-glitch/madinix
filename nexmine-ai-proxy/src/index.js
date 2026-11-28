// NexMine AI proxy (Cloudflare Worker). The browser calls this directly: nothing goes through Firebase.
// Order of answering: instant hand-written replies (greetings) -> AI providers one after another (Gemini, ChatGPT, Cohere)
// -> hand-written topic answers -> platform library -> a short "not available" message.
import { CFG, ask, health } from "./ai.js";

const json = (data, status, cors) => new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });

const hits = new Map();   // light per-visitor limit (resets when the Worker restarts). Add a Cloudflare rate-limiting rule for stronger protection.
function tooMany(ip, max) {
  const now = Date.now(); const list = (hits.get(ip) || []).filter((t) => now - t < 60000); list.push(now); hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

export default {
  async fetch(request, env) {
    // Open by default (any website may call it). To restrict it, set the variable ALLOWED_ORIGINS, for example
    // "https://nexmine-53de7.web.app,https://nexmine-53de7.firebaseapp.com,http://localhost:5173"
    const origin = request.headers.get("Origin") || "";
    const allowed = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
    const cors = {
      "Access-Control-Allow-Origin": !allowed.length ? "*" : allowed.includes(origin) ? origin : allowed[0],
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin",
    };
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    const keys = { gemini: env.GEMINI_API_KEY || "", openai: env.OPENAI_API_KEY || "", cohere: env.COHERE_API_KEY || "" };
    CFG.GEMINI_MODEL = env.GEMINI_MODEL; CFG.OPENAI_MODEL = env.OPENAI_MODEL; CFG.COHERE_MODEL = env.COHERE_MODEL;
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    const url = new URL(request.url);

    if (request.method === "GET") {   // open the Worker address in a browser to see this
      if (url.pathname === "/health") { if (tooMany(`h${ip}`, 5)) return json({ error: "Too many tests. Wait a minute." }, 429, cors); return json(await health(keys), 200, cors); }
      return json({ ok: true, service: "nexmine-ai-proxy", keysFound: { gemini: keys.gemini.length > 10, openai: keys.openai.length > 10, cohere: keys.cohere.length > 10 } }, 200, cors);
    }
    if (request.method !== "POST") return json({ error: "Method not allowed" }, 405, cors);

    try {
      if (tooMany(ip, 30)) return json({ error: "Too many questions. Please wait a minute and try again." }, 429, cors);
      const d = await request.json();
      const message = String(d.message ?? "").trim();
      if (!message || message.length > 2000) return json({ error: "Write between 1 and 2000 characters." }, 400, cors);
      const history = (Array.isArray(d.history) ? d.history : []).slice(-10)
        .filter((t) => t && ["user", "assistant"].includes(t.role) && typeof t.content === "string").map((t) => ({ role: t.role, content: t.content.slice(0, 4000) }));
      const language = ["en", "sw", "luo"].includes(d.language) ? d.language : "en";
      const r = await ask({ history, question: message, audience: d.role === "researcher" ? "researcher" : "miner", language, keys });
      return json({ ...r, notice: "AI-generated guidance. Not legal or engineering advice." }, 200, cors);
    } catch (e) {
      return json({ error: "Could not read the request." }, 400, cors);
    }
  },
};
