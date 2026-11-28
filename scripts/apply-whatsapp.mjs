// Applies the small edits that connect the WhatsApp pages to your existing files.
// Run from the project folder:  node scripts/apply-whatsapp.mjs
// Safe to run twice. Each changed file is first copied to <name>.bak-whatsapp. Anything it cannot find is listed so you can paste it by hand.
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const base = path.join(root, "frontend", "src");
const edits = [
 {
  "file": "lib/config.js",
  "done": "whatsapp:",
  "pairs": [
   [
    "export const SUPPORT = { email: \"\", phone: \"\" };",
    "export const SUPPORT = { email: \"\", phone: \"\", whatsapp: \"\" };   // whatsapp: put the support number here, for example \"+2547XXXXXXXX\""
   ]
  ]
 },
 {
  "file": "lib/portals.js",
  "done": "\"WhatsApp\"",
  "pairs": [
   [
    "\"Share Your Story\", \"Contact and Support\"]",
    "\"Share Your Story\", \"Contact and Support\", \"WhatsApp\"]"
   ],
   [
    "\"Messages\", \"Map\"",
    "\"Messages\", \"WhatsApp\", \"Map\""
   ],
   [
    "\"Environmental Education\", \"My Profile\"]",
    "\"Environmental Education\", \"WhatsApp\", \"My Profile\"]"
   ]
  ]
 },
 {
  "file": "pages/Dashboard.jsx",
  "done": "WhatsApp.jsx",
  "pairs": [
   [
    "import Support from \"../components/Support.jsx\";",
    "import Support from \"../components/Support.jsx\";\nimport WhatsApp from \"../components/WhatsApp.jsx\";"
   ],
   [
    "const VIEW = {",
    "const VIEW = { WhatsApp: \"whatsapp\","
   ],
   [
    "{view === \"support\" && <Support />}",
    "{view === \"whatsapp\" && <WhatsApp />}\n        {view === \"support\" && <Support />}"
   ]
  ]
 },
 {
  "file": "components/Support.jsx",
  "done": "WhatsAppSupport",
  "pairs": [
   [
    "import { SUPPORT } from \"../lib/config.js\";",
    "import { SUPPORT } from \"../lib/config.js\";\nimport { WhatsAppSupport } from \"./WhatsApp.jsx\";"
   ],
   [
    "{SUPPORT.phone}</a>}</p>}</article></div>",
    "{SUPPORT.phone}</a>}</p>}\n          <div className=\"mt-3\"><WhatsAppSupport /></div></article></div>"
   ]
  ]
 },
 {
  "file": "components/ExpertDirectory.jsx",
  "done": "WhatsApp:",
  "pairs": [
   [
    "{e.availability && <div>",
    "{e.whatsapp && <div><dt className=\"inline font-semibold text-goldhi\">WhatsApp: </dt><dd className=\"inline\">available once your request is accepted</dd></div>}\n              {e.availability && <div>"
   ]
  ]
 }
];

const needed = ["lib/whatsapp.js", "styles/whatsapp.css", "components/WhatsApp.jsx"];
const missing = needed.filter((f) => !existsSync(path.join(base, f)));
if (missing.length) { console.error("Missing new files (copy them into frontend/src first):", missing.join(", ")); process.exit(1); }

let problems = 0;
for (const e of edits) {
  const file = path.join(base, e.file);
  if (!existsSync(file)) { console.warn("SKIPPED (file not found): frontend/src/" + e.file); problems++; continue; }
  let text = readFileSync(file, "utf8");
  if (text.includes(e.done)) { console.log("already done:    frontend/src/" + e.file); continue; }
  let changed = false;
  for (const [from, to] of e.pairs) {
    if (text.includes(from)) { text = text.replace(from, to); changed = true; }
    else { console.warn("NOT FOUND in frontend/src/" + e.file + ":\n    " + from.slice(0, 90) + "\n    (see docs/WHATSAPP.md for the manual edit)"); problems++; }
  }
  if (changed) { copyFileSync(file, file + ".bak-whatsapp"); writeFileSync(file, text); console.log("updated:         frontend/src/" + e.file); }
}
console.log(problems ? "\nFinished with " + problems + " item(s) to do by hand." : "\nAll connected. Now set SUPPORT.whatsapp in frontend/src/lib/config.js and run: npm run dev");
