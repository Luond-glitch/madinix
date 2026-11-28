// Creates demo accounts, or one real administrator.
//   Demo accounts:   node scripts/seed.mjs
//   Real admin:      node scripts/seed.mjs --admin you@example.com 'Strong@Password1'
// Needs a service-account key (Firebase console > Project settings > Service accounts > Generate new private key).
// Keep that file OUT of git:  set GOOGLE_APPLICATION_CREDENTIALS=path\to\key.json
import { existsSync, readFileSync } from "node:fs";
import { initializeApp, applicationDefault, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

const PW_SUFFIX = "~nexmine";   // must match frontend/src/lib/pw.js
const MINER_DOMAIN = "miners.example.com";
// Uses scripts/serviceAccountKey.json when present (kept out of git), otherwise GOOGLE_APPLICATION_CREDENTIALS.
const keyFile = new URL("./serviceAccountKey.json", import.meta.url);
initializeApp({ credential: existsSync(keyFile) ? cert(JSON.parse(readFileSync(keyFile, "utf8"))) : applicationDefault(), projectId: "nexmine-53de7" });
const auth = getAuth(), db = getFirestore();

const DEMO = [
  { role: "admin", email: "admin@nexmine.demo", name: "Super Administrator", pw: "Admin@Demo2026" },
  { role: "expert", email: "demo.expert@nexmine.demo", name: "Demo Environmental Officer", pw: "Expert@Demo2026", phone: "+254700000000" },
  { role: "miner", username: "demo_miner", pw: "Miner@123", phone: "+254700000001" },
  { role: "researcher", email: "demo.researcher@nexmine.demo", name: "Demo Student", pw: "Student@123" },
];

async function ensure(a) {
  const email = a.role === "miner" ? `${a.username}@${MINER_DOMAIN}` : a.email;
  try { await auth.getUserByEmail(email); console.log("exists: ", email); return; } catch { /* not found: create it */ }
  const u = await auth.createUser({ email, password: a.pw + PW_SUFFIX, displayName: a.name || a.username });
  const base = { role: a.role, active: true, language: "en", createdAt: FieldValue.serverTimestamp() };
  if (a.role === "miner") await db.doc(`users/${u.uid}`).set({ ...base, username: a.username, phone: a.phone });
  else await db.doc(`users/${u.uid}`).set({ ...base, fullName: a.name, email, ...(a.phone ? { phone: a.phone } : {}) });
  if (a.role === "admin") await auth.setCustomUserClaims(u.uid, { admin: true });
  if (a.role === "expert") {
    await db.doc(`licences/demo-eia-001`).set({ uid: u.uid, createdAt: FieldValue.serverTimestamp() });
    await db.doc(`experts/${u.uid}`).set({ name: a.name, firm: "Demo Environmental Consultants", location: "Bondo Town", county: "Siaya", licence: "DEMO/EIA/001",
      qualifications: "BSc Environmental Science", expertise: "EIA, rehabilitation planning, waste management", years: 8, bio: "", availability: "available", services: [],
      whatsapp: false, verification: "pending", ratingSum: 0, ratingCount: 0, createdAt: FieldValue.serverTimestamp() });
  }
  console.log("created:", a.username || email, " / ", a.pw);
}

if (process.argv[2] === "--admin") {
  const [, , , email, pw] = process.argv;
  if (!email || !pw || pw.length < 10) { console.error("Usage: node scripts/seed.mjs --admin EMAIL 'PASSWORD (10+ characters)'"); process.exit(1); }
  await ensure({ role: "admin", email, name: "Administrator", pw });
} else for (const a of DEMO) await ensure(a);
process.exit(0);
