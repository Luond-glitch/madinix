// worker/src/ai.js
// Providers with failover: Gemini + Cohere (round-robin).
// Library answers first; then providers one at a time; if one errors,
// times out or says UNSURE, the next takes over; if all fail, answer from library.
import { contextBlock, retrieve } from "./rag.js";
import {
  isSwahili,
  libraryAnswer,
  manualReply,
  manualTopic,
  quickReply,
} from "./manual.js";

const TIMEOUT = 15000;
const HEALTH_TIMEOUT = 6000;
const DEADLINE = 40000;
const E = (k) => (globalThis.__ENV || {})[k];

const MODELS = {
  get Gemini() {
    return [
      E("GEMINI_MODEL"),
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite",
      "gemini-flash-latest",
      "gemini-2.0-flash",
    ];
  },
  get Cohere() {
    return [
      E("COHERE_MODEL"),
      "command-r-08-2024",
      "command-r-plus-08-2024",
      "command-a-03-2025",
    ];
  },
};

let rr = 0;
const lastOk = {};
const cooldown = {};

const SYSTEM = `You are the assistant of the Responsible Mineral Extraction and Environmental Protection Platform for Kenya, starting with Abimbo (Bondo, Siaya County). Guiding principle: consult before you mine, protect lives, protect the environment.
IN SCOPE: the earth's valuable minerals and materials, including gold and other metals, gemstones, industrial minerals such as limestone and soda ash, and construction materials such as stone, sand, gravel, murram and clay (what they are, where they occur, how they are found, excavated and processed, their uses and history, and how to extract them legally and responsibly in Kenya); greetings, thanks and small talk (answer warmly in the user's language and invite a mining or environment question); questions about who you are or what you can do; and anything about the environment, mining and quarrying: artisanal and small-scale mining, sand harvesting, EIA, EMCA 1999, Mining Act 2016, permits, NEMA and other authorities, mine, quarry, pit and shaft safety, occupational health, dust and noise, mercury and cyanide, water, soil, tailings, waste, rehabilitation, community participation, and how to use this platform.
For broad questions in scope, give a useful general answer first, then say what to confirm with an authority or expert.
Official sources you may point people to: nema.go.ke (NEMA), mining.go.ke (State Department for Mining), new.kenyalaw.org (Kenya Law).
RULES:
- Never invent laws, section numbers, penalties, permit requirements, dimensions or references. If you are not sure of an exact provision, say so and point to NEMA, the State Department for Mining or Kenya Law.
- Rules and responsible authorities can differ by material and county. Do not assume that a rule for gold also applies to sand, stone or other materials.
- You are not a lawyer, mining engineer, regulator or licensed EIA expert. For site-specific decisions recommend a licensed EIA expert.
- If someone reports cracks, falling rocks, ground movement, a collapsing pit or quarry face or an unstable shaft: tell them to evacuate now and get a professional inspection first.
- Use simple, structured language. Reply in the language the user writes in (English or Kiswahili).
- Reply exactly OFF_TOPIC only when the message is clearly unrelated (sport, celebrities, entertainment, coding, etc.). Anything about minerals, mining, quarrying, excavation, rocks, metals, sand or the environment is in scope.
- Reply exactly UNSURE only if you genuinely cannot give any reliable answer. Never use it for greetings.`;

const AUD = {
  miner: "\nAudience: a miner or community member. Be practical and plain.",
  researcher:
    "\nAudience: a student or researcher. Be academic and precise; never fabricate citations, say when you cannot verify a source.",
};

const LANGLINE = {
  en: "",
  sw: "\nThe user chose Kiswahili: reply in clear Kiswahili.",
  luo: "\nThe user chose Dholuo: reply in Dholuo only if you are confident of correct Dholuo, otherwise reply in simple English and say briefly that Dholuo support is limited.",
};

const OFF = {
  en: "I can only help with environment, mining and quarrying topics: minerals and earth materials, safety, environmental protection, EIA and Kenyan regulations. Try asking about one of those.",
  sw: "Ninaweza kusaidia tu kuhusu mazingira na uchimbaji: madini, mawe na mchanga, usalama, ulinzi wa mazingira, EIA na sheria za Kenya. Jaribu kuuliza kuhusu mojawapo.",
};

const NONE = {
  en: "The AI assistant is not available right now and I do not have a ready answer for that. Try asking about EIA, EMCA, NEMA, permits, shaft safety or mercury, open the Environmental Regulations or Authorities pages, or send a request to a verified EIA expert.",
  sw: "Msaidizi wa AI hapatikani sasa na sina jibu tayari kwa swali hilo. Jaribu kuuliza kuhusu EIA, EMCA, NEMA, vibali, usalama wa mashimo au zebaki, fungua kurasa za Sheria na Mamlaka, au tuma ombi kwa mtaalamu wa EIA aliyethibitishwa.",
};

const IN_SCOPE =
  /gold|dhahabu|mining|\bmine\b|miner|\bore\b|mineral|madini|nugget|alluvial|quartz|\brock|metal|copper|\biron\b|\bgem(s|stones?)?\b|limestone|soda ash|\bstones?\b|\bmawe\b|\bsand\b|mchanga|gravel|kokoto|murram|\bclay\b|quarr|excavat|\bpit\b|shaft|environment|mazingira|water|soil|nema|\beia\b|emca|permit|kibali|uchimbaji|machimbo/;

class ProviderError extends Error {
  constructor(code, msg) {
    super(msg);
    this.code = code;
  }
}

async function post(url, headers, payload, timeoutMs = TIMEOUT) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    const raw = await r.text();
    let j = {};
    try {
      j = JSON.parse(raw);
    } catch {
      /* not JSON */
    }
    if (!r.ok) {
      const e = j.error ?? j;
      throw new ProviderError(
        r.status,
        String((typeof e === "object" ? e.message : e) || raw).slice(0, 140)
      );
    }
    return j;
  } catch (e) {
    if (e instanceof ProviderError) throw e;
    throw new ProviderError(
      "net",
      e.name === "AbortError" ? "timeout" : e.message
    );
  } finally {
    clearTimeout(timer);
  }
}

const callers = (keys) => ({
  async Gemini(system, msgs, model, timeoutMs) {
    const body = {
      systemInstruction: { parts: [{ text: system }] },
      generationConfig: { maxOutputTokens: 2048 },
      contents: msgs.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
    };
    const urls = [
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`,
    ];
    if (keys.gemini.startsWith("AQ.")) urls.reverse();
    let last;
    for (const u of urls) {
      try {
        const j = await post(
          u,
          { "x-goog-api-key": keys.gemini },
          body,
          timeoutMs
        );
        const t = (j?.candidates?.[0]?.content?.parts || [])
          .map((p) => p.text || "")
          .join("");
        if (!t) throw new ProviderError("empty", "no content returned");
        return t;
      } catch (e) {
        last = e;
        if (![400, 401, 403, 404].includes(e.code)) throw e;
      }
    }
    throw last;
  },

  async Cohere(system, msgs, model, timeoutMs) {
    const j = await post(
      "https://api.cohere.com/v2/chat",
      { Authorization: `Bearer ${keys.cohere}` },
      {
        model,
        max_tokens: 1500,
        messages: [{ role: "system", content: system }, ...msgs],
      },
      timeoutMs
    );
    return j.message.content[0].text;
  },
});

async function runModels(
  name,
  fn,
  system,
  msgs,
  timeoutMs = TIMEOUT,
  isHealth = false
) {
  const models = [...new Set([lastOk[name], ...MODELS[name]].filter(Boolean))];
  let last;
  const tried = [];
  for (const m of models) {
    try {
      const t = await fn(system, msgs, m, timeoutMs);
      lastOk[name] = m;
      return t;
    } catch (e) {
      last = e;
      tried.push(`${m}=${e.code}`);
      if (!isHealth && ![400, 404].includes(e.code)) throw e;
      if (isHealth && e.code === "net") continue;
    }
  }
  throw new ProviderError(
    last?.code || "unknown",
    `${last?.message || "failed"} [models tried: ${tried.join(", ")}]`
  );
}

const usable = (k) => typeof k === "string" && k.trim().length > 10;

function providers(keys) {
  const c = callers(keys);
  return [
    ["Gemini", keys.gemini],
    ["Cohere", keys.cohere],
  ]
    .filter(([, k]) => usable(k))
    .map(([n]) => ({
      name: n,
      run: (s, m, t) => runModels(n, c[n], s, m, t, false),
    }));
}

const why = (e) =>
  e instanceof ProviderError
    ? `HTTP ${e.code}: ${e.message}`
    : e?.name || "unknown";

export async function health(keys) {
  const ps = providers(keys);
  if (!ps.length) {
    return [{ provider: null, ok: false, error: "No API keys configured" }];
  }

  return Promise.all(
    ps.map(async (p) => {
      try {
        await p.run(
          "Reply with the word OK.",
          [{ role: "user", content: "ping" }],
          HEALTH_TIMEOUT
        );
        return { provider: p.name, ok: true, model: lastOk[p.name] };
      } catch (e) {
        return { provider: p.name, ok: false, error: why(e) };
      }
    })
  );
}

function fallback(question, failed, errors) {
  let text = manualTopic(question);
  let sources = [];
  if (!text) ({ text, sources } = libraryAnswer(question));
  if (!text) text = isSwahili(question) ? NONE.sw : NONE.en;
  return {
    answer: text,
    provider: null,
    offline: true,
    tried: failed,
    errors,
    sources,
  };
}

export async function ask({
  history = [],
  question,
  audience = "miner",
  language = "en",
  keys = {},
  context,
}) {
  const q = manualReply(question) || quickReply(question);
  if (q) return { answer: q, provider: null, tried: [], errors: [], sources: [] };

  const lang = language === "sw" || isSwahili(question) ? "sw" : "en";
  const live = providers(keys).filter((p) => (cooldown[p.name] || 0) < Date.now());
  if (!live.length) return fallback(question, [], []);

  const k = rr++ % live.length;
  const ordered = [...live.slice(k), ...live.slice(0, k)];
  const clean = [...history];
  while (clean.length && clean[0].role !== "user") clean.shift();
  const msgs = [...clean, { role: "user", content: question }];

  let ctx = { text: "", sources: [] };
  try {
    ctx = contextBlock(retrieve(question)) || ctx;
  } catch (e) {
    console.error("retrieve failed:", e);
  }

  const system =
    SYSTEM +
    (AUD[audience] || AUD.miner) +
    (LANGLINE[language] || "") +
    (ctx?.text || "");

  const failed = [];
  const errors = [];
  const t0 = Date.now();

  for (const p of ordered) {
    if (Date.now() - t0 > DEADLINE) break;
    let text;
    try {
      text = ((await p.run(system, msgs)) || "").trim();
    } catch (e) {
      if ([401, 403, 429].includes(e.code)) {
        cooldown[p.name] = Date.now() + (e.code === 429 ? 120000 : 600000);
      }
      failed.push(p.name);
      errors.push(`${p.name}: ${why(e)}`);
      continue;
    }

    const head = text.toUpperCase().slice(0, 10);
    if (head.startsWith("OFF_TOPIC") && IN_SCOPE.test(question.toLowerCase())) {
      failed.push(p.name);
      continue;
    }
    if (head.startsWith("OFF_TOPIC")) {
      return {
        answer: OFF[lang],
        provider: p.name,
        tried: failed,
        errors,
        sources: [],
      };
    }
    if (head.startsWith("UNSURE") || text.length < 2) {
      failed.push(p.name);
      continue;
    }

    return {
      answer: text,
      provider: p.name,
      tried: failed,
      errors,
      sources: ctx?.sources || [],
    };
  }

  return fallback(question, failed, errors);
}