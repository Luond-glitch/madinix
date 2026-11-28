import admin from "firebase-admin";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serviceAccount = JSON.parse(fs.readFileSync(path.join(__dirname, "service-account.json"), "utf8"));
admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
const auth = admin.auth(), db = admin.firestore(), now = admin.firestore.FieldValue.serverTimestamp();

const SUFFIX = "~nexmine";   // the app adds this to every password before sending it to Firebase
const DEMO = [
  { role: "admin", email: "admin@nexmine.demo", name: "Super Administrator", pw: "Admin@Demo2026" },
  { role: "expert", email: "demo.expert@nexmine.demo", name: "Demo Environmental Officer", pw: "Expert@Demo2026", phone: "+254700000000" },
  { role: "miner", username: "demo_miner", pw: "Miner@123", phone: "+254700000001" },
  { role: "researcher", email: "demo.researcher@nexmine.demo", name: "Demo Student", pw: "Student@123" },
];

for (const a of DEMO) {
  const email = a.role === "miner" ? `${a.username}@miners.example.com` : a.email;
  let user;
  try { user = await auth.getUserByEmail(email); await auth.updateUser(user.uid, { password: a.pw + SUFFIX, disabled: false }); }
  catch (e) { if (e.code !== "auth/user-not-found") throw e; user = await auth.createUser({ email, password: a.pw + SUFFIX, displayName: a.name || a.username }); }

  const profile = { role: a.role, active: true, language: "en", ...(a.phone ? { phone: a.phone } : {}),
    ...(a.role === "miner" ? { username: a.username } : { fullName: a.name, email }) };
  await db.doc(`users/${user.uid}`).set({ ...profile, createdAt: now }, { merge: true });

  if (a.role === "admin") await auth.setCustomUserClaims(user.uid, { admin: true });
  if (a.role === "expert") {
    await db.doc("licences/demo-eia-001").set({ uid: user.uid, createdAt: now }, { merge: true });
    const ex = await db.doc(`experts/${user.uid}`).get();
    if (!ex.exists) await db.doc(`experts/${user.uid}`).set({ name: a.name, firm: "Demo Environmental Consultants", location: "Bondo Town", county: "Siaya",
      licence: "DEMO/EIA/001", qualifications: "BSc Environmental Science", expertise: "EIA, rehabilitation planning", years: 8, bio: "", availability: "available",
      services: [], whatsapp: false, verification: "pending", ratingSum: 0, ratingCount: 0, createdAt: now });
  }
  console.log("ready:", email, "/", a.pw);
}
process.exit(0);