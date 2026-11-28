import { setGlobalOptions } from "firebase-functions/v2";
import { onCall, HttpsError } from "firebase-functions/v2/https";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { REGION } from "./config.js";
import { ask, health } from "./ai.js";

initializeApp();
setGlobalOptions({ region: REGION, maxInstances: 10 });
const db = getFirestore();

// API keys come from functions/.env (loaded when the functions are deployed). They never reach the website.
const keys = () => ({ 
  gemini: process.env.GEMINI_API_KEY || "", 
  openai: process.env.OPENAI_API_KEY || "", 
  cohere: process.env.COHERE_API_KEY || "" 
});

async function rateLimit(uid, max) {   // at most `max` questions per minute per person
  const ref = db.doc(`rate_limits/${uid}`);
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref); 
    const now = Date.now(); 
    const d = s.exists ? s.data() : { start: now, count: 0 };
    if (now - d.start > 60000) { d.start = now; d.count = 0; }
    if (d.count >= max) throw new HttpsError("resource-exhausted", "Too many questions. Please wait a minute and try again.");
    tx.set(ref, { start: d.start, count: d.count + 1 });
  });
}

export const chat = onCall({ timeoutSeconds: 90 }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Please sign in.");
  
  // 1. Fetch user profile. If it doesn't exist, default to a safe fallback instead of crashing.
  const userDoc = await db.doc(`users/${req.auth.uid}`).get();
  const u = userDoc.exists ? userDoc.data() : { role: "miner", active: true };

  // 2. (Optional) If you want to strictly block disabled accounts, uncomment the next line:
  // if (u.active === false) throw new HttpsError("permission-denied", "This account is not active.");

  const d = req.data || {}; 
  const message = String(d.message ?? "").trim();
  if (!message || message.length > 2000) throw new HttpsError("invalid-argument", "Write between 1 and 2000 characters.");
  
  const history = (Array.isArray(d.history) ? d.history : []).slice(-10)
    .filter((t) => t && ["user", "assistant"].includes(t.role) && typeof t.content === "string")
    .map((t) => ({ role: t.role, content: t.content.slice(0, 4000) }));
  
  await rateLimit(req.auth.uid, 20);
  
  const r = await ask({ 
    history, 
    question: message, 
    audience: u.role === "researcher" ? "researcher" : "miner", 
    language: ["en", "sw", "luo"].includes(d.language) ? d.language : "en", 
    keys: keys() 
  });
  
  // 3. Log AI usage. Using .catch() ensures that if the database write fails, the AI answer is still returned.
  await db.collection("ai_usage").add({ 
    userId: req.auth.uid, 
    provider: r.provider || (r.offline ? "library" : "built-in"), 
    createdAt: FieldValue.serverTimestamp() 
  }).catch((err) => console.error("Failed to log AI usage:", err));
  
  return { ...r, notice: "AI-generated guidance. Not legal or engineering advice." };
});

const needAdmin = (req) => { if (req.auth?.token?.admin !== true) throw new HttpsError("permission-denied", "Administrators only."); };

export const aiHealth = onCall({ timeoutSeconds: 60 }, async (req) => { 
  needAdmin(req); 
  return health(keys()); 
});

export const setUserActive = onCall(async (req) => {   // disabling the Auth account stops sign-in immediately
  needAdmin(req);
  const { uid, active } = req.data || {};
  if (typeof uid !== "string" || typeof active !== "boolean") throw new HttpsError("invalid-argument", "Bad request.");
  if (uid === req.auth.uid) throw new HttpsError("failed-precondition", "You cannot deactivate your own account.");
  await getAuth().updateUser(uid, { disabled: !active });
  await db.doc(`users/${uid}`).update({ active });
  await db.collection("audit_logs").add({ adminId: req.auth.uid, action: active ? "user_activate" : "user_deactivate", detail: `user ${uid}`, createdAt: FieldValue.serverTimestamp() });
  return { ok: true };
});

// Password reset by phone: the person first proves they own the number with Firebase's SMS code, which signs them in as a
// temporary phone user. This function then sets the new password on the one account that uses that number.
export const resetPasswordByPhone = onCall(async (req) => {
  const phone = req.auth?.token?.phone_number;
  if (!phone || req.auth.token.firebase?.sign_in_provider !== "phone") throw new HttpsError("unauthenticated", "Verify your phone number first.");
  const pw = req.data?.newPassword;
  if (typeof pw !== "string" || pw.length < 6 || pw.length > 200) throw new HttpsError("invalid-argument", "Choose a longer password.");
  const found = await db.collection("users").where("phone", "==", phone).limit(2).get();
  if (found.size !== 1) throw new HttpsError("not-found", "No single account uses this phone number.");
  const target = found.docs[0].id;
  if (target === req.auth.uid) throw new HttpsError("failed-precondition", "Not allowed.");
  await getAuth().updateUser(target, { password: pw, disabled: false });
  await getAuth().deleteUser(req.auth.uid);   // remove the temporary phone user
  await db.collection("audit_logs").add({ adminId: "system", action: "password_reset_phone", detail: `user ${target}`, createdAt: FieldValue.serverTimestamp() }).catch(() => {});
  return { ok: true };
});

export * from "./triggers.js";