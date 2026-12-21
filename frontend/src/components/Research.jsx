import { useState } from "react";
import { addDoc, collection, doc, query, serverTimestamp, where } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import LIB from "../lib/library.js";
import { PHONE_IN_TEXT, THREAD_TOPICS, fmtDate, friendly, newest, useDocLive, useQ } from "../lib/data.js";

const name = (u) => u.username || u.fullName || "Member";

function ThreadView({ id, back }) {
  const { user } = useAuth(); const { t } = useI18n(); const [r, setR] = useState(""); const [err, setErr] = useState("");
  const th = useDocLive(() => doc(db, "threads", id), [id]);
  const replies = useQ(() => collection(db, "threads", id, "replies"), [id]);
  const reply = async (e) => {
    e.preventDefault(); if (PHONE_IN_TEXT.test(r)) return setErr(t("Please remove phone numbers and other personal contact details."));
    try { await addDoc(collection(db, "threads", id, "replies"), { authorId: user.uid, authorName: name(user), body: r.trim(), createdAt: serverTimestamp() }); setR(""); setErr(""); } catch (x) { setErr(friendly(x)); }
  };
  if (!th.data) return <p className="panel">{th.error || (th.data === null ? t("Discussion not found.") : t("Loading…"))}</p>;
  const list = [...(replies.data || [])].sort((a, b) => -newest(a, b));
  return (
    <article className="panel pop">
      <button onClick={back} className="glow mb-3 text-sm font-semibold">{t("Back to discussions")}</button>
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{th.data.title}</h1>
      <p className="text-sm text-moss">{t(th.data.topic)} · {th.data.authorName} ({th.data.authorRole}) · {fmtDate(th.data.createdAt)}</p>
      <p className="mt-4 whitespace-pre-wrap">{th.data.body}</p>
      <h2 className="mt-6 font-display text-xl font-semibold text-goldhi">{t("Replies")} ({list.length})</h2>
      <ul className="mt-2 space-y-2">{list.map((x) => <li key={x.id} className="rounded-lg bg-white/10 p-3 text-sm"><b className="text-goldhi">{x.authorName}</b> · {fmtDate(x.createdAt)}<br />{x.body}</li>)}</ul>
      <form onSubmit={reply} className="mt-3 flex gap-2"><label htmlFor="rp" className="sr-only">{t("Reply")}</label>
        <input id="rp" className="field" maxLength={2000} value={r} onChange={(e) => setR(e.target.value)} placeholder={t("Write a reply")} /><button className="btn btn-gold" disabled={r.trim().length < 2}>{t("Reply")}</button></form>
      {err && <p role="alert" className="mt-3 rounded-lg bg-red-100 p-2 text-sm text-red-800">{err}</p>}
    </article>
  );
}

export function Discussions() {
  const { user } = useAuth(); const { t } = useI18n(); const [open, setOpen] = useState(null); const [form, setForm] = useState(false); const [f, setF] = useState({ title: "", body: "", topic: "" }); const [err, setErr] = useState("");
  const { data, error } = useQ(() => query(collection(db, "threads"), where("hidden", "==", false)), []);
  const list = [...(data || [])].sort(newest);
  const create = async (e) => {
    e.preventDefault();
    if ([f.title, f.body].some((x) => PHONE_IN_TEXT.test(x))) return setErr(t("Please remove phone numbers and other personal contact details."));
    try { await addDoc(collection(db, "threads"), { authorId: user.uid, authorName: name(user), authorRole: user.role, title: f.title.trim(), body: f.body.trim(), topic: f.topic, hidden: false, replyCount: 0, createdAt: serverTimestamp() });
      setF({ title: "", body: "", topic: "" }); setForm(false); setErr(""); } catch (x) { setErr(friendly(x)); }
  };
  if (open) return <ThreadView id={open} back={() => setOpen(null)} />;
  return (
    <section className="pop">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Research discussions")}</h1>
        <button onClick={() => setForm(!form)} className="btn btn-gold" aria-expanded={form}>{form ? t("Cancel") : t("Start a discussion")}</button></div>
      <p className="mt-1 text-moss">{t("Ask questions, share methods and look for collaborators. Do not post phone numbers or accuse named people.")}</p>
      {form && <form onSubmit={create} className="panel mt-4 space-y-3">
        <div><label htmlFor="dt" className="label">{t("Title")}</label><input id="dt" required minLength={5} maxLength={140} className="field" value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div><label htmlFor="dp" className="label">{t("Topic")}</label><select id="dp" required className="field" value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })}><option value="">{t("Choose a topic")}</option>{THREAD_TOPICS.map((x) => <option key={x} value={x}>{t(x)}</option>)}</select></div>
        <div><label htmlFor="db" className="label">{t("Your question or idea")}</label><textarea id="db" required minLength={20} maxLength={4000} rows={5} className="field" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></div>
        <button className="btn btn-gold">{t("Post")}</button></form>}
      {(err || error) && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>}
      {data && !list.length && <p className="panel mt-4">{t("No discussions yet. Start the first one.")}</p>}
      <div className="mt-4 space-y-3">{list.map((d, n) => (
        <button key={d.id} onClick={() => setOpen(d.id)} style={{ animationDelay: `${n * 50}ms` }} className="panel pop block w-full py-4 text-left transition duration-300 hover:-translate-y-0.5 hover:border-goldhi sm:py-4">
          <h2 className="glow font-display text-lg font-semibold">{d.title}</h2>
          <p className="text-xs text-moss">{t(d.topic)} · {d.authorName} ({d.authorRole}) · {fmtDate(d.createdAt)} · {d.replyCount || 0} {t("replies")}</p></button>))}</div>
    </section>
  );
}

export function ResearchLibrary() {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const added = useQ(() => collection(db, "resources"), []);
  const all = [...(added.data || []).map((r) => ({ ...r, added: true })), ...LIB.research];

  const items = all.filter((i) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    const raw = JSON.stringify(i).toLowerCase();
    const tr = [i.title, i.issuer, i.category, i.summary].map((v) => (v ? t(v) : "")).join(" ").toLowerCase();
    return raw.includes(needle) || tr.includes(needle);
  });

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Research library")}</h1>
      <p className="mt-1 max-w-3xl">{t("Links to official and authoritative sources. Academic papers are added by administrators once checked; the AI assistant never invents references.")}</p>
      <label htmlFor="rq" className="label mt-4">{t("Search")}</label>
      <input id="rq" className="field max-w-md" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Search:")} />
      {added.error && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{added.error}</p>}
      {!items.length && <p className="panel mt-4">{t("Nothing matches that search.")}</p>}
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {items.map((r, n) => (
          <article key={r.id ?? r.url} className="panel pop transition duration-300 hover:-translate-y-1 hover:border-goldhi" style={{ animationDelay: `${n * 50}ms` }}>
            <p className="text-xs font-bold text-goldhi">
              {t(r.category)}{r.added && ` · ${t("added by administrator")}`}
            </p>
            <h2 className="glow font-display text-lg font-semibold">{t(r.title)}</h2>
            <p className="text-sm text-moss">{t(r.issuer)}</p>
            {r.summary && <p className="mt-2 text-sm">{t(r.summary)}</p>}
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="btn btn-gold mt-3 text-sm">{t("Open source")}</a>
          </article>
        ))}
      </div>
    </section>
  );
}

const TOPIC_GROUPS = [
  ["Topics for every mineral", ["Environmental Impact Assessment for mining projects", "Environmental audits and monitoring", "Mining and water quality", "Water use permits and water stewardship", "Acid mine drainage",
    "Mining waste and tailings", "Dust and air quality", "Noise, blasting and vibration", "Mine rehabilitation and closure", "Biodiversity and protected areas", "Climate change and mining",
    "Energy use and renewable energy at mines", "Occupational health and safety in mining", "Community participation and benefit sharing", "Land rights, compensation and resettlement",
    "Cultural heritage and mining", "Sustainable mining practices", "Circular economy and reuse of mine waste"]],
  ["Law and governance", ["Environmental legislation in Kenya", "The Mining Act and mineral rights", "Mining licences and permits", "Mineral royalties and revenue sharing",
    "Artisanal and small-scale mining formalisation", "Mineral dealing, export and traceability", "Value addition and the raw mineral export policy", "Court decisions affecting mining"]],
  ["Gold and metals", ["Environmental impacts of artisanal gold mining", "Mercury use and pollution", "Mercury-free gold processing", "Cyanide and processing chemicals",
    "Copper, iron ore, manganese and chromite mining", "Coal mining and its environmental impacts"]],
  ["Quarrying and construction minerals", ["Quarrying and building stone", "Sand harvesting and river sand", "Limestone and cement raw materials", "Clay, murram and ballast extraction"]],
  ["Salts, fluorspar and gemstones", ["Soda ash and trona at Lake Magadi", "Fluorspar mining and fluoride pollution", "Gemstone mining: ruby, tsavorite and sapphire", "Diatomite, gypsum and salt"]],
  ["Mineral sands, rare earths and critical minerals", ["Titanium and zircon mineral sands (Kwale)", "Rare earth elements and niobium (Mrima Hills)", "Radioactive minerals and radiation protection", "Critical minerals and the energy transition"]],
  ["Research methods", ["Environmental baseline studies", "Water and soil sampling for mining impacts", "Remote sensing and GIS for mine monitoring", "Social impact assessment", "Health risk assessment around mines", "Post-mining land use planning"]],
];

export function Topics({ ask }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");
  const groups = TOPIC_GROUPS.map(([g, list]) => [g, list.filter((x) => `${x} ${g}`.toLowerCase().includes(q.toLowerCase()))]).filter(([, list]) => list.length);
  let n = 0;
  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Mining and environmental topics")}</h1>
      <p className="mt-1 max-w-3xl text-moss">{t("Choose a topic and the AI assistant will give an overview, key terms and where to read more. Topics cover every mineral, and some are about one mineral. For laws and official documents see the Research Library.")}</p>
      <label htmlFor="tq" className="label mt-4">{t("Search")}</label>
      <input id="tq" className="field max-w-md" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Try water, gold, quarry, law")} />
      {!groups.length && <p className="panel mt-4">{t("Nothing matches that search.")}</p>}
      {groups.map(([g, list]) => (
        <div key={g} className="mt-6">
          <h2 className="mb-3 font-display text-xl font-semibold text-goldhi shadow-text">{t(g)}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((tp) => (
            <article key={tp} className="panel pop flex flex-col justify-between transition duration-300 hover:-translate-y-1 hover:border-goldhi" style={{ animationDelay: `${Math.min(n++, 10) * 30}ms` }}>
              <h3 className="glow font-display text-lg font-semibold">{t(tp)}</h3>
              <button onClick={() => ask(`Give me an overview of: ${tp}. Include key terms, Kenyan examples where relevant, and what to read next.`)} className="btn btn-gold mt-4 text-sm">{t("Ask the assistant")}</button></article>))}</div>
        </div>))}
    </section>
  );
}