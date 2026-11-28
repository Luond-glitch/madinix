// Hand-written replies. Edit manual.json to add or change phrases and topic answers.
// "replies": instant answers to exact phrases.  "rules": [regex, answer] used whenever the AI providers are unavailable.
import M from "./manual.json";
import { retrieve } from "./rag.js";

const RULES = M.rules.map(([p, r]) => [new RegExp(p, "i"), r]);
const norm = (t) => t.toLowerCase().replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ").trim();

const GREET = "hello|hallo|hi|hey|hiya|habari(?: yako| za asubuhi| za mchana| za jioni| za siku| gani| zenu)?|hujambo|hamjambo|jambo|mambo(?: vipi)?|vipi|niaje|sasa|salamu|shikamoo|marahaba|good (?:morning|afternoon|evening|day)|how are you doing|how are you|how is it going|hali yako|u hali gani|uko aje|za asubuhi";
const THANKS = "thanks|thank you|thank you very much|asante(?: sana)?|shukrani|nashukuru";
const BYE = "bye|goodbye|see you|kwaheri|tutaonana|baadaye";
const FILL = "there|friend|rafiki|bro|boss|sir|madam|please|tafadhali|yako|wako|assistant|bot|msaidizi|na|and|all|everyone|wote";
const SW = new Set("habari hujambo hamjambo jambo mambo vipi niaje salamu shikamoo marahaba asante shukrani nashukuru kwaheri tutaonana baadaye sasa hali uko aje msaidizi tafadhali".split(" "));
const HELLO = { en: "Hello! I'm the Responsible Gold Mining assistant. Ask me about safe gold mining, environmental protection, EIA, permits or Kenyan mining and environmental law.",
  sw: "Habari! Mimi ni msaidizi wa Uchimbaji Dhahabu kwa Uwajibikaji. Niulize kuhusu usalama wa uchimbaji, ulinzi wa mazingira, tathmini ya athari za mazingira (EIA), vibali au sheria za Kenya." };
const WELL = { en: "I'm well, thank you! ", sw: "Nzuri sana, asante! " };
const THX = { en: "You're welcome! Ask me anytime about mining safety or the environment.", sw: "Karibu sana! Niulize wakati wowote kuhusu usalama wa uchimbaji au mazingira." };
const BYER = { en: "Goodbye! Stay safe and protect the environment.", sw: "Kwaheri! Kaa salama na ulinde mazingira." };

export const isSwahili = (text) => norm(text).split(" ").some((w) => SW.has(w));
export const manualReply = (text) => M.replies[norm(text)] || null;

export function quickReply(text) {
  const t = norm(text);
  if (!t || t.split(" ").length > 8) return null;
  const lang = isSwahili(text) ? "sw" : "en";
  let rest = t;
  for (const p of [BYE, THANKS, GREET, FILL]) rest = rest.replace(new RegExp(`\\b(?:${p})\\b`, "g"), " ");
  if (rest.trim()) return null;   // there is a real question in it: send to the models
  if (new RegExp(`\\b(?:${BYE})\\b`).test(t)) return BYER[lang];
  if (new RegExp(`\\b(?:${THANKS})\\b`).test(t)) return THX[lang];
  const asks = /how are you|how is it going|habari yako|hali yako|u hali gani|uko aje|habari gani|mambo vipi|vipi/.test(t);
  return (asks ? WELL[lang] : "") + HELLO[lang];
}

export function manualTopic(text) {
  for (const [re, reply] of RULES) if (re.test(text)) return reply;
  return null;
}

export function libraryAnswer(question) {
  const docs = retrieve(question, 2);
  if (!docs.length) return { text: null, sources: [] };
  const parts = docs.map((d) => {
    const r = d.ref;
    if (d.kind === "Regulation") return `${r.title}: ${r.purpose} For miners: ${r.mining}`;
    if (d.kind === "Website") return `${r.name}: ${r.what} ${r.contact || ""}`.trim();
    if (d.kind === "Education module") return `${r.title}: ${r.summary} ${r.points.slice(0, 2).join(" ")}`;
    if (d.kind === "Hotline") return `${r.name}: ${r.when} ${r.phones.join(", ") || r.email || ""}`;
    return `${r.title}: ${r.intro} Do: ${r.do.slice(0, 2).join(" ")}`;
  });
  return { text: parts.join("\n\n"), sources: docs.map((d) => ({ title: d.title, url: d.url, kind: d.kind })) };
}
