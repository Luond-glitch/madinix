// Answers that come straight from the platform's own content (library.json), with no AI call.
import { LIB, retrieve } from "./rag.js";
import { COUNTIES, NEMA, MINING } from "./offices.js";

const norm = (s) => String(s).toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();
export const isSwahili = (q) => /\b(habari|mambo|jambo|hujambo|asante|tafadhali|naomba|nataka|nauliza|ninaweza|unaweza|vipi|nini|gani|sheria|madini|uchimbaji|mchanga|mawe|dhahabu|mazingira|usalama|kibali|shimo|mgodi|zebaki|sianidi|msaada|wapi|ofisi|jinsi|nyufa|inaporomoka|imeporomoka)\b/i.test(q);

// ---------- text builders ----------
const law = (id) => LIB.regulations.find((r) => r.id === id);
const guideText = (g) => { const l = law(g.law);
  return [g.title, g.intro, "", "Do:", ...g.do.map((x) => `- ${x}`), "", "Do not:", ...g.dont.map((x) => `- ${x}`), "", `Get help: ${g.help}`, l ? `Related law: ${l.title} (${l.link})` : ""].join("\n").trim(); };
const eduText = (e) => [e.title, e.summary, "", ...e.points.map((p, i) => `${i + 1}. ${p}`), "", e.caution].join("\n").trim();
const regText = (r) => [r.title, r.purpose, `For miners: ${r.mining}`, `Regulator: ${r.regulator}`, r.note ? `Note: ${r.note}` : "", `Read it: ${r.link}`].filter(Boolean).join("\n");
const siteText = (s) => [`${s.name}: ${s.what}`, s.url, s.contact || "", s.note || ""].filter(Boolean).join("\n");
const supportLine = (i) => `- ${i.name}: ${i.phones.join(" or ") || "no number listed"}${i.extra ? ` (${i.extra.join(", ")})` : ""}${i.email ? `. Email ${i.email}` : ""}. ${i.when}${i.note ? ` Note: ${i.note}` : ""}`;
const supportText = (groups) => groups.map((g) => `${g.group}:\n${g.items.map(supportLine).join("\n")}`).join("\n\n");

const BY_ID = new Map();
for (const g of LIB.guides) BY_ID.set(g.id, () => guideText(g));
for (const e of LIB.edu) BY_ID.set(e.id, () => eduText(e));
for (const r of LIB.regulations) BY_ID.set(r.id, () => regText(r));

// ---------- greetings ----------
const GREET = /^(hi|hello|hey|hallo|habari|habari yako|habari za asubuhi|habari za mchana|habari za jioni|mambo|mambo vipi|jambo|hujambo|salama|niaje|good morning|good afternoon|good evening)( there| assistant| bot| rafiki)?$/;
const THANKS = /^(ok |okay |great )?(thanks|thank you|thanks a lot|thank you very much|asante|asante sana|shukran)( so much)?$/;
const BYE = /^(bye|goodbye|see you|kwaheri)$/;
const WHO = /(who are you|what are you|what can you do|how can you help|wewe ni nani|unaweza kufanya nini|unasaidia nini)/;
const R = {
  greet: { en: "Hello! I am the assistant of the Responsible Mineral Extraction and Environmental Protection Platform. Ask me about minerals, mining and quarrying safety, EIA, NEMA, permits, mercury or protecting the environment.",
           sw: "Habari! Mimi ni msaidizi wa jukwaa la Uchimbaji Madini kwa Uwajibikaji na Ulinzi wa Mazingira. Niulize kuhusu madini, usalama wa uchimbaji, EIA, NEMA, vibali, zebaki au ulinzi wa mazingira." },
  thanks: { en: "You are welcome! Ask me anything else about mining, quarrying or protecting the environment.", sw: "Karibu! Niulize chochote kingine kuhusu uchimbaji, mawe au ulinzi wa mazingira." },
  bye: { en: "Goodbye. Stay safe, and consult before you mine.", sw: "Kwaheri. Kaa salama, na shauriana kabla ya kuchimba." },
  who: { en: "I am the platform's assistant. I explain minerals and earth materials, how to mine and quarry legally and safely in Kenya, EIA and NEMA rules, permits, mercury and cyanide, water and soil protection, and how to use this platform. I am not a lawyer or an engineer, so for your own site, ask a licensed EIA expert.",
         sw: "Mimi ni msaidizi wa jukwaa hili. Ninaeleza kuhusu madini, uchimbaji salama na kisheria nchini Kenya, EIA na NEMA, vibali, zebaki na sianidi, na ulinzi wa maji na udongo. Mimi si wakili wala mhandisi, kwa hivyo kwa eneo lako wasiliana na mtaalamu wa EIA aliyeidhinishwa." },
};
export function quickReply(question) {
  const n = norm(question), l = isSwahili(question) ? "sw" : "en";
  if (GREET.test(n)) return R.greet[l];
  if (THANKS.test(n)) return R.thanks[l];
  if (BYE.test(n)) return R.bye[l];
  if (n.length < 60 && WHO.test(n)) return R.who[l];
  return "";
}

// ---------- dashboard topics (Research.jsx > Topics) -> library entries ----------
// Topics not listed here go to the AI, which receives the closest library entries as context.
const TOPIC_MAP = new Map();
for (const [topic, ids] of [
  ["Environmental Impact Assessment for mining projects", ["eia", "emca"]],
  ["Environmental audits and monitoring", ["eia"]],
  ["Mining and water quality", ["g-water-protect", "water"]],
  ["Water use permits and water stewardship", ["water", "g-water-protect"]],
  ["Mining waste and tailings", ["g-tailings", "waste"]],
  ["Dust and air quality", ["g-air"]],
  ["Mine rehabilitation and closure", ["g-rehab", "e-close"]],
  ["Occupational health and safety in mining", ["osha", "e-safe", "g-ppe"]],
  ["Sustainable mining practices", ["e-recovery", "e-close"]],
  ["Environmental legislation in Kenya", ["emca", "eia", "waste"]],
  ["The Mining Act and mineral rights", ["mining"]],
  ["Mining licences and permits", ["licence", "e-steps"]],
  ["Artisanal and small-scale mining formalisation", ["licence", "mining"]],
  ["Environmental impacts of artisanal gold mining", ["g-mercury", "e-deposits"]],
  ["Mercury use and pollution", ["g-mercury", "minamata"]],
  ["Mercury-free gold processing", ["e-recovery", "g-mercury"]],
  ["Cyanide and processing chemicals", ["g-cyanide"]],
  ["Quarrying and building stone", ["e-deposits", "g-shaft"]],
  ["Sand harvesting and river sand", ["e-deposits", "g-water-protect"]],
  ["Limestone and cement raw materials", ["e-deposits"]],
  ["Clay, murram and ballast extraction", ["e-deposits"]],
]) TOPIC_MAP.set(norm(topic), ids);

function topicOverview(raw) {
  const m = raw.match(/overview of:\s*(.+?)(?:\.\s*include|$)/i); if (!m) return "";
  const ids = TOPIC_MAP.get(norm(m[1])); if (!ids) return "";
  const parts = ids.filter((id) => BY_ID.has(id)).map((id) => BY_ID.get(id)());
  if (!parts.length) return "";
  return `Overview: ${m[1].trim()} (from the platform library)\n\n${parts.join("\n\n---\n\n")}\n\nAsk me a follow-up question if you want more detail.`;
}

// ---------- page navigation ("take me to ...") ----------
const NAV_LEAD = /^(take me to|go to|open|show me|navigate to|nipeleke|fungua|nenda)\s+(the\s+|my\s+)?(.+)$/;
const NAV = [
  [/nema.*office|office.*nema/, "nema", "the NEMA County Offices page"],
  [/mining.*office|regional office/, "miningOffices", "the Mining Regional Offices page"],
  [/research library/, "library", "the Research Library"],
  [/discussion/, "discuss", "the Research Discussions page"],
  [/mining topics|topics/, "topics", "the Mining Topics page"],
  [/safety/, "safety", "the Mining Safety guides"],
  [/environmental protection|environment/, "environment", "the Environmental Protection guides"],
  [/regulation|\blaws?\b|sheria/, "regs", "the Environmental Regulations page"],
  [/authorit|websites?/, "sites", "the Authorities page"],
  [/\bmap\b|ramani/, "map", "the Community Map"],
  [/stories|story/, "stories", "the Community Stories page"],
  [/expert/, "experts", "the EIA Experts directory"],
  [/suggest/, "suggest", "the Suggest a Law page"],
  [/education/, "edu", "the Mining Education page"],
  [/checklist|self.?assess/, "checklist", "the Self-Assessment checklist"],
  [/rehabilitation log|rehab log/, "rehab", "the Rehabilitation Log"],
  [/reports?|records/, "reports", "the Reports and Records page"],
  [/support|contact/, "support", "the Contact and Support page"],
];
function navReply(n) {
  const m = n.match(NAV_LEAD); if (!m) return "";
  const hit = NAV.find(([re]) => re.test(m[3])); if (!hit) return "";
  return `Opening ${hit[2]} for you. NAVIGATE:${hit[1]}`;
}

// ---------- manual answers (exact and precise matches only; everything else goes to the AI) ----------
const DANGER = /(trapped|cave in|caving in|is collapsing|has collapsed|have collapsed|collapsed|cracks? (in|on|are|have|appeared|opening)|falling rocks?|rocks? (is|are) falling|ground (is )?(moving|cracking|shaking)|wall (is )?(moving|cracking|collapsing)|inaporomoka|imeporomoka|nyufa|wamekwama|amekwama)/;
const EMERGENCY_SW = "DHARURA: Ikiwa ardhi inapasuka, mawe yanaanguka, au ukuta wa shimo, machimbo au mgodi unasogea: ondoka sasa, zuia watu wengine wasiingie, na piga 999 au 112. Usirudi ndani kuokoa watu. Subiri waokoaji waliofunzwa. Usirudi kazini hadi mtaalamu aliyehitimu akague eneo.";
const HOTLINE = /(emergency (number|contact|numbers)|ambulance|red cross|hotline|report (a |an )?(pollution|incident|spill|dumping)|namba ya dharura|nambari ya dharura|nema (contact|number|phone))/;
const OFFICE = /\b(office|offices|ofisi)\b/;

const LEAD = /^(tell me about|tell me more about|explain|what is the|what is|what are|show me|about|give me|read)\s+/;
const KEYS = new Map();
const addKey = (k, fn) => { const x = norm(k); if (x.length > 2 && !KEYS.has(x)) KEYS.set(x, fn); };
for (const g of LIB.guides) { addKey(g.title, BY_ID.get(g.id)); addKey(g.title.split(":")[0], BY_ID.get(g.id)); }
for (const e of LIB.edu) { addKey(e.title, BY_ID.get(e.id)); addKey(e.title.split(":")[0], BY_ID.get(e.id)); }
for (const r of LIB.regulations) { addKey(r.title, BY_ID.get(r.id)); addKey(r.title.replace(/\(.*?\)/g, ""), BY_ID.get(r.id)); }
for (const [a, id] of [["emca", "emca"], ["eia regulations", "eia"], ["mining act", "mining"], ["mining act 2016", "mining"], ["osha", "osha"], ["wiba", "wiba"], ["water act", "water"], ["minamata convention", "minamata"], ["waste management regulations", "waste"]]) addKey(a, BY_ID.get(id));

const findCounty = (n) => COUNTIES.find((c) => ` ${n} `.includes(` ${norm(c)} `));
function officeText(county) {
  const c = norm(county), lines = [];
  const nema = NEMA.find((o) => norm(o[0]) === c);
  lines.push(nema ? `NEMA ${nema[0]}: ${nema[1]}${nema[2] ? `. Phone ${nema[2]}` : ""}.` : `NEMA: no ${county} office is listed on this platform. See nema.go.ke or the NEMA Offices page.`);
  const mines = MINING.filter((o) => ` ${norm(o[2])} `.includes(` ${c} `) || norm(o[2]).includes(c));
  if (mines.length) for (const m of mines) lines.push(`Mining: ${m[0]} office. ${m[1]}. Covers ${m[2]}.${m[3] ? ` Email ${m[3]}.` : ""}`);
  else lines.push("Mining: no regional office is listed for this county. Ask the State Department for Mining (ps@mining.go.ke).");
  return `Offices for ${county} County (from the platform's Authorities pages):\n\n${lines.join("\n")}\n\nOffice details can change, so confirm by phone or email before you travel.`;
}

export function manualReply(question) {
  const raw = String(question || "").trim(); if (!raw) return "";
  const n = norm(raw);
  const ov = topicOverview(raw); if (ov) return ov;
  if (DANGER.test(n)) return isSwahili(raw) ? EMERGENCY_SW : `${LIB.emergency}\n\nDo not return until a qualified person has inspected the site. See the guide "Pit, quarry and shaft collapse: warning signs and prevention" for more.`;
  const t = raw.match(/^topic:([a-z0-9-]+)$/i); if (t && BY_ID.has(t[1])) return BY_ID.get(t[1])();
  const hit = KEYS.get(n.replace(LEAD, "").trim()) || KEYS.get(n); if (hit) return hit();
  if (HOTLINE.test(n)) {
    const env = /nema|pollut|spill|dump|incident/.test(n);
    return supportText(LIB.support.filter((g) => !env || /Emergency|Environmental/.test(g.group)));
  }
  if (OFFICE.test(n)) { const c = findCounty(n); if (c) return officeText(c); }
  const nav = navReply(n); if (nav) return nav;
  return "";
}

// ---------- looser topic match, used only when no AI provider can answer ----------
const TOPIC_RULES = [
  [/mercury|zebaki|amalgam/, "g-mercury"], [/cyanide|sianidi/, "g-cyanide"],
  [/collaps|unstable|warning sign|cave/, "g-shaft"], [/dust|gas|ventilat|oxygen|vumbi/, "g-air"],
  [/ppe|protective|hard hat|helmet|boots/, "g-ppe"], [/flood|water in (the )?(pit|shaft|quarry)|after rain/, "g-water"],
  [/river|well|spring|stream|muddy|wash water|water pollution|polluted water/, "g-water-protect"],
  [/soil|topsoil|vegetation|erosion/, "g-soil"], [/tailings|spoil|waste/, "g-tailings"],
  [/rehabilit|restor|abandoned|closing|close the|refill/, "g-rehab"], [/emergency|first aid|rescue/, "g-emergency"],
  [/support|timber|prop|rock bolt|structure|design/, "e-structures"],
  [/emca/, "emca"], [/\beia\b|impact assessment/, "eia"], [/mining act/, "mining"], [/osha|occupational/, "osha"],
  [/wiba|work injury|compensation/, "wiba"], [/minamata/, "minamata"], [/water act/, "water"], [/cadastre|artisanal permit|licen[cs]e regulations/, "licence"],
  [/permit|licen[cs]e|start|begin|steps|kibali|anza/, "e-steps"], [/deposit|alluvial|placer|reef/, "e-deposits"],
  [/process|recover|crush|panning|sluic/, "e-recovery"], [/business|money|cost|sell|buyer|cooperative/, "e-business"], [/safe|safety|usalama/, "e-safe"],
];
export function manualTopic(question) {
  const n = norm(question); if (!n) return "";
  const direct = manualReply(question); if (direct) return direct;
  for (const [re, id] of TOPIC_RULES) if (re.test(n) && BY_ID.has(id)) return `${BY_ID.get(id)()}\n\n(The AI assistant is offline, so this is a ready answer from the platform library.)`;
  return "";
}

// ---------- last resort: best matching library entries ----------
const docText = (d) => d.kind === "Regulation" ? regText(d.ref) : d.kind === "Website" ? siteText(d.ref) : d.kind === "Education module" ? eduText(d.ref) : d.kind === "Hotline" ? supportLine(d.ref) : guideText(d.ref);
export function libraryAnswer(question) {
  const docs = retrieve(question, 2);
  if (!docs.length) return { text: "", sources: [] };
  return { text: `From the platform library (the AI assistant is offline):\n\n${docs.map(docText).join("\n\n---\n\n")}`, sources: docs.map((d) => ({ title: d.title, url: d.url, kind: d.kind })) };
}