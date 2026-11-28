import { useEffect, useState } from "react";
import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { friendly } from "../lib/data.js";
import { searchLibrary } from "../lib/library.js";

// Firestore has no full-text search, so the newest records are fetched and filtered here. For a much larger platform, add a search service.
const snip = (t, n = 150) => { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n)}…` : s; };

export default function Search({ q, go }) {
  const [groups, setGroups] = useState(null); const [err, setErr] = useState("");
  useEffect(() => {
    (async () => {
      setGroups(null); setErr("");
      const tokens = (q.toLowerCase().match(/[a-z0-9]{2,}/g) || []);
      const g = {}; const add = (name, item) => { (g[name] ||= []); if (g[name].length < 6) g[name].push(item); };
      searchLibrary(tokens).forEach((d) => add(d.g[0], { title: d.title, snippet: snip(d.body), view: d.g[1], url: d.url || null }));
      const hit = (text) => tokens.every((t) => text.toLowerCase().includes(t));
      try {
        const get = async (qy) => (await getDocs(qy)).docs.map((x) => ({ id: x.id, ...x.data() }));
        const [ex, st, th, rs] = await Promise.all([
          get(query(collection(db, "experts"), where("verification", "==", "verified"), limit(100))),
          get(query(collection(db, "stories"), where("status", "==", "approved"), limit(100))),
          get(query(collection(db, "threads"), where("hidden", "==", false), limit(100))),
          get(query(collection(db, "resources"), limit(100)))]);
        ex.filter((e) => hit(`${e.name} ${e.firm} ${e.county} ${e.location} ${e.expertise}`)).forEach((e) => add("EIA experts", { title: e.name, snippet: snip(`${e.firm || ""} ${e.location}, ${e.county}. ${e.expertise || ""}`), view: "experts", url: null }));
        st.filter((s) => hit(`${s.title} ${s.body}`)).forEach((s) => add("Community stories", { title: s.title, snippet: snip(s.body), view: "stories", url: null }));
        th.filter((t) => hit(`${t.title} ${t.body}`)).forEach((t) => add("Research discussions", { title: t.title, snippet: snip(t.body), view: "discuss", url: null }));
        rs.filter((r) => hit(`${r.title} ${r.summary || ""}`)).forEach((r) => add("Research library", { title: r.title, snippet: snip(r.summary), view: "library", url: r.url }));
      } catch (e) { setErr(friendly(e)); }
      setGroups(Object.entries(g).map(([name, items]) => ({ name, items })));
    })();
  }, [q]);
  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">Search: {q}</h1>
      {err && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{err}</p>}
      {groups && !groups.length && <p className="panel mt-4">Nothing found. Try a different word, such as mercury, NEMA, permit or shaft.</p>}
      {groups?.map((g) => (
        <div key={g.name} className="mt-5"><h2 className="mb-2 font-display text-xl font-semibold text-goldhi shadow-text">{g.name}</h2>
          <ul className="space-y-2">{g.items.map((i, n) => (
            <li key={n} className="panel py-3 sm:py-3"><button onClick={() => go(i.view)} className="glow text-left font-display text-lg font-semibold">{i.title}</button>
              {i.snippet && <p className="text-sm">{i.snippet}</p>}
              {i.url && <a href={i.url} target="_blank" rel="noopener noreferrer" className="glow text-sm font-semibold text-goldhi underline">Open source</a>}</li>))}</ul></div>))}
    </section>
  );
}
