import LIB from "../data/library.json";
export default LIB;

// Plain-text search over the built-in library (laws, websites, guides, education, hotlines, research sources, infrastructure).
const GROUP = { Regulation: ["Laws and regulations", "regs"], Website: ["Websites and authorities", "sites"], "Education module": ["Mining education", "edu"], Hotline: ["Hotlines and support", "support"], Infra: ["Mineral infrastructure", "infra"] };
export function searchLibrary(tokens) {
  const docs = [];
  for (const r of LIB.regulations) docs.push({ g: GROUP.Regulation, title: r.title, body: r.purpose, url: r.link, text: `${r.title} ${r.purpose} ${r.mining} ${r.regulator} ${r.note || ""}` });
  for (const s of LIB.sites) docs.push({ g: GROUP.Website, title: s.name, body: s.what, url: s.url, text: `${s.name} ${s.what} ${s.contact || ""}` });
  for (const g of LIB.guides) docs.push({ g: ["Safety and environment guides", g.topic === "safety" ? "safety" : "environment"], title: g.title, body: g.intro, url: "", text: [g.title, g.intro, g.tag || "", ...g.do, ...g.dont].join(" ") });
  for (const e of LIB.edu) docs.push({ g: GROUP["Education module"], title: e.title, body: e.summary, url: "", text: [e.title, e.summary, ...e.points].join(" ") });
  for (const g of LIB.support) for (const i of g.items) docs.push({ g: GROUP.Hotline, title: i.name, body: i.when, url: "", text: `${i.name} ${i.when} ${i.phones.join(" ")} ${i.email || ""}` });
  for (const r of LIB.research) docs.push({ g: ["Research library", "library"], title: r.title, body: r.summary, url: r.url, text: `${r.title} ${r.summary} ${r.issuer}` });
  for (const x of [...(LIB.infrastructure || []), ...(LIB.projects || [])]) docs.push({ g: GROUP.Infra, title: x.name, body: x.description, url: x.url, text: `${x.name} ${x.mineral} ${x.location} ${x.description} ${x.stage}` });
  return docs.filter((d) => tokens.every((t) => d.text.toLowerCase().includes(t)));
}
