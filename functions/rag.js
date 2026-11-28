// Finds library entries that match a question so the assistant can answer from the platform's own content and cite it.
import { readFileSync } from "node:fs";

export const LIB = JSON.parse(readFileSync(new URL("./library.json", import.meta.url), "utf8"));
const STOP = new Set("the and for are what how can does should have with that this from your you about into when where which who why our any not but all was were will would could their there they them then than also been being its i me my we us to of in on at as is a an be do if or by ni na kwa ya wa la za katika hii huo yake yangu je nini gani vipi".split(" "));
const ALIAS = { gold: "gold deposits alluvial reef recovery mercury", dhahabu: "gold mining", emca: "emca environmental management coordination act", eia: "eia impact assessment",
  nema: "nema authority", osha: "occupational safety health", wiba: "work injury benefits", shaft: "shaft pit collapse", mercury: "mercury minamata", cyanide: "cyanide",
  permit: "licence permit artisanal", licence: "licence permit", kenya: "", mining: "" };

const tok = (t) => new Set((t.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !STOP.has(w)));

function corpus() {
  const d = [];
  for (const r of LIB.regulations) d.push({ title: r.title, url: r.link, kind: "Regulation", text: `${r.title} ${r.purpose} ${r.mining} ${r.regulator} ${r.note || ""}`, ref: r });
  for (const s of LIB.sites) d.push({ title: s.name, url: s.url, kind: "Website", text: `${s.name} ${s.what} ${s.contact || ""} ${s.note || ""}`, ref: s });
  for (const g of LIB.guides) d.push({ title: g.title, url: "", kind: "Platform guide", text: [g.title, g.intro, ...g.do, ...g.dont, g.help].join(" "), ref: g });
  for (const e of LIB.edu) d.push({ title: e.title, url: "", kind: "Education module", text: [e.title, e.summary, ...e.points, e.caution].join(" "), ref: e });
  for (const g of LIB.support) for (const i of g.items) d.push({ title: i.name, url: "", kind: "Hotline", text: [i.name, i.when, i.phones.join(" "), i.email || "", i.note || ""].join(" "), ref: i });
  return d;
}
export const DOCS = corpus();
const DF = {};
for (const d of DOCS) { d.tok = tok(d.text); for (const w of d.tok) DF[w] = (DF[w] || 0) + 1; }

export function retrieve(question, k = 3) {
  const q = tok(question);
  for (const w of [...q]) for (const x of tok(ALIAS[w] || "")) q.add(x);
  const scored = [];
  for (const d of DOCS) { let s = 0; for (const w of q) if (d.tok.has(w)) s += 4 / (1 + (DF[w] || 0)); if (s > 0.9) scored.push([s, d]); }
  return scored.sort((a, b) => b[0] - a[0]).slice(0, k).map((x) => x[1]);
}

export function contextBlock(docs) {
  if (!docs.length) return { text: "", sources: [] };
  const lines = docs.map((d) => {
    const r = d.ref; let body;
    if (d.kind === "Regulation") body = `${r.purpose} For miners: ${r.mining} Regulator: ${r.regulator}. ${r.note || ""}`;
    else if (d.kind === "Website") body = `${r.what} ${r.contact || ""} ${r.note || ""}`;
    else if (d.kind === "Education module") body = `${r.summary} ${r.points.join(" ")} Caution: ${r.caution}`;
    else if (d.kind === "Hotline") body = `${r.when} Phones: ${r.phones.join(", ") || "none listed"}. ${r.email || ""} ${r.note || ""}`;
    else body = `${r.intro} Do: ${r.do.join("; ")}. Do not: ${r.dont.join("; ")}. Get help: ${r.help}`;
    return `- [${d.kind}] ${d.title} (${d.url || "platform guide"}): ${body}`;
  });
  const text = "\n\nPLATFORM LIBRARY ENTRIES relevant to this question. Base your answer on them first, say which entry you used, and do not add provisions they do not contain. If they do not answer the question, say the platform library does not cover it and give a careful general answer.\n" + lines.join("\n");
  return { text, sources: docs.map((d) => ({ title: d.title, url: d.url, kind: d.kind })) };
}
