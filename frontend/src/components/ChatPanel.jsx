import { useEffect, useRef, useState } from "react";
import { askAi } from "../lib/aiClient.js";
import { useAuth } from "../lib/auth.jsx";
import { friendly } from "../lib/data.js";
import { useI18n } from "../lib/i18n.jsx";

const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
const LANGS = { "en-KE": "English", "sw-KE": "Kiswahili" };

export const WELCOME = `Welcome to MADINIX

I am your AI Mining Assistant. Here is what you can do on this platform:

Learn & Research
• [Read Mining Laws & Regulations](view:regs)
• [Explore the Research Library](view:library) and [Discussions](view:discuss)

Safety & Protection
• [Access Mining Safety Guides](view:safety)
• [View Environmental Protection](view:environment)

Community & Maps
• [View the Community Map](view:map) (report incidents)
• [Find NEMA County Offices](view:nema) & [Mining Regional Offices](view:miningOffices)
• [Read or Share Community Stories](view:stories)

Expert Services
• [Find and consult verified EIA Experts](view:experts)
• [Suggest a new Environmental Law](view:suggest)

**What would you like to explore first? Ask me a question, or say "take me to the map".**`;

// Turns [text](view:regs) into a button and **text** into bold. Everything else stays plain text.
function Rich({ text, go }) {
  const parts = []; const re = /\[([^\]]+)\]\(view:([A-Za-z]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0, m, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) parts.push(text.slice(last, m.index));
    if (m[1]) parts.push(<button key={i++} type="button" onClick={() => go?.(m[2])} className="glow font-semibold text-goldhi underline">{m[1]}</button>);
    else parts.push(<b key={i++}>{m[3]}</b>);
    last = re.lastIndex;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export default function ChatPanel({ title, starter = WELCOME, seed, onSeedDone, setView, isFloating }) {
  const [msgs, setMsgs] = useState([{ role: "assistant", content: starter }]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const { lang: appLang, t } = useI18n(); const { user } = useAuth();
  const [lang, setLang] = useState(appLang === "sw" ? "sw-KE" : "en-KE");
  const [err, setErr] = useState("");
  const handled = useRef(null);   // the last seed we already sent
  const end = useRef(null); const rec = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, busy]);

  const send = async (q) => {
    q = (q ?? text).trim(); if (!q || busy) return;
    const history = msgs.slice(1).map(({ role, content }) => ({ role, content })).slice(-10);
    setMsgs((m) => [...m, { role: "user", content: q }]); setText(""); setErr(""); setBusy(true);
    try {
      const r = await askAi({ message: q, history, language: appLang, role: user.role });
      let answer = r.answer || "";
      const nav = answer.match(/NAVIGATE:([A-Za-z]+)/);
      if (nav && setView) setView(nav[1]);
      answer = answer.replace(/\s*NAVIGATE:[A-Za-z]+/g, "").trim();
      setMsgs((m) => [...m, { role: "assistant", content: answer, by: r.provider, issues: r.provider ? [] : r.errors, offline: r.offline, sources: r.sources }]);
    } catch (e) { setErr(friendly(e)); } finally { setBusy(false); }
  };

  // A seed is {q, n}: a new object for every topic click, so each click is sent, even the same topic twice.
  useEffect(() => {
    if (!seed || handled.current === seed) return;
    handled.current = seed;
    send(typeof seed === "string" ? seed : seed.q);
    onSeedDone?.();
  }, [seed]); // eslint-disable-line react-hooks/exhaustive-deps

  const mic = () => {
    if (listening) return rec.current?.stop();
    const r = new SR(); rec.current = r; r.lang = lang; r.interimResults = true; r.continuous = false;
    let final = "";
    r.onstart = () => { setListening(true); setErr(""); };
    r.onresult = (e) => { final = Array.from(e.results).map((x) => x[0].transcript).join(" "); setText(final); };
    r.onerror = (e) => setErr(e.error === "not-allowed" ? "Microphone blocked. Allow access." : "Could not hear you. Try again.");
    r.onend = () => { setListening(false); if (final.trim()) send(final); };
    r.start();
  };

  return (
    <section className={`panel pop flex flex-col ${isFloating ? "h-[500px] max-h-[80vh] border-gold/50" : "h-[72vh] min-h-[420px]"}`} aria-label={title}>
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-gold/30 pb-3">
        <h1 className="font-display text-lg font-extrabold text-goldhi shadow-text">{title}</h1>
        <label className="flex items-center gap-2 text-xs">{t("Voice language")}
          <select value={lang} onChange={(e) => setLang(e.target.value)} className="rounded bg-white px-2 py-1 text-canopy">
            {Object.entries(LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></label>
      </div>

      <div className="gold-scroll flex-1 space-y-3 overflow-y-auto py-4 pr-1" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`pop flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm ${m.role === "user" ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "border border-gold/30 bg-white/10"}`}>
              {m.role === "assistant" ? <Rich text={m.content} go={setView} /> : m.content}
              {m.sources?.length > 0 && (<p className="mt-3 text-xs"><b className="text-goldhi">From this platform: </b>{m.sources.map((s, j) => s.url
                ? <a key={j} href={s.url} target="_blank" rel="noopener noreferrer" className="glow mr-3 inline-block underline">{s.title}</a>
                : <span key={j} className="mr-3 inline-block">{s.title} (guide)</span>)}</p>)}
              {m.offline && <p className="mt-2 text-xs text-goldhi/80">Answered offline.</p>}
              {import.meta.env.DEV && m.issues?.length > 0 && <p className="mt-2 text-xs text-white/60">Error: {m.issues.join("; ")}</p>}
              {m.by && <p className="mt-2 text-[10px] text-goldhi/80">AI by {m.by}. Not legal advice.</p>}
            </div>
          </div>
        ))}
        {busy && <div className="flex gap-1 px-4 text-2xl text-goldhi" aria-label="Thinking"><span className="dot">.</span><span className="dot">.</span><span className="dot">.</span></div>}
        <div ref={end} />
      </div>

      {err && <p role="alert" className="mb-2 rounded-lg bg-red-100 p-2 text-xs text-red-800">{err}</p>}

      <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex shrink-0 items-end gap-2 border-t border-gold/30 pt-3">
        <label htmlFor="q" className="sr-only">Your question</label>
        <textarea id="q" rows={1} maxLength={2000} className="field max-h-32 resize-none text-sm" value={text} disabled={busy}
          placeholder={listening ? t("Listening… speak now") : t("Ask about mining, safety, EIA or the law")}
          onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }} />
        {SR && (
          <button type="button" onClick={mic} aria-pressed={listening} aria-label={listening ? "Stop listening" : "Speak your question"}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-canopy transition hover:bg-goldhi ${listening ? "listening bg-goldhi" : ""}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.900V22h2v-3.100A7 7 0 0 0 19 12h-2z" /></svg>
          </button>)}
        <button className="btn btn-gold h-10 px-4 text-sm" disabled={busy || !text.trim()}>{t("Send")}</button>
      </form>
    </section>
  );
}