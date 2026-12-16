// src/lib/aiClient.js
// The browser calls the Cloudflare Worker that proxies Cohere / OpenAI / Gemini.
// No API keys are ever in the browser.

const WORKER_URL =
  import.meta.env.VITE_AI_WORKER_URL ||
  "https://nexmine.nexmine-company.workers.dev";

const explain = (status, text) => {
  if (status === 429) return "Too many questions. Please wait a minute.";
  if (status === 403) return "This site is not allowed to use the assistant.";
  if (status === 400) return text || "Please write a valid question.";
  if (status >= 500) return "The assistant is temporarily unavailable. Please try again.";
  return "The assistant is temporarily unavailable. Please try again.";
};

export async function askAi({ message, history = [], language = "en", portal = "miner" }) {
  try {
    const res = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history, language, portal }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(explain(res.status, errText));
    }
    const data = await res.json();
    // Worker's ai.js returns { answer, provider, tried, errors, sources, notice }
    return { ...data, reply: data.answer };
  } catch (e) {
    console.error("AI call failed:", e);
    if (e?.name === "TypeError" || /Failed to fetch|NetworkError/.test(e?.message || "")) {
      throw new Error("Cannot reach the service. Check your internet connection.");
    }
    throw e instanceof Error ? e : new Error("The assistant is temporarily unavailable. Please try again.");
  }
}

export async function aiHealth() {
  try {
    const res = await fetch(`${WORKER_URL}/health`, { method: "GET" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (e) {
    console.error("AI health failed:", e);
    throw new Error("Cannot reach the AI health endpoint.");
  }
}