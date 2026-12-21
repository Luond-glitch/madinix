import { createContext, useContext, useEffect, useState } from "react";
import {
  browserLocalPersistence, browserSessionPersistence, createUserWithEmailAndPassword,
  deleteUser, onAuthStateChanged, sendPasswordResetEmail, setPersistence,
  signInWithEmailAndPassword, signOut, GoogleAuthProvider, signInWithPopup
} from "firebase/auth";
import { deleteDoc, doc, getDoc, onSnapshot, serverTimestamp, setDoc, updateDoc } from "firebase/firestore";
import { auth, db } from "./firebase.js";
import { minerEmail, normalizePhone, toFirebasePw, licenceKey } from "./pw.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);
const MISMATCH = "Those details don't match an account. Check them and try again.";

export function authMessage(e, portal) {
  const c = e?.code || "";
  if (c === "auth/email-already-in-use") return portal === "miner" ? "That username is already taken." : "An account with that email already exists.";
  if (["auth/invalid-credential", "auth/user-not-found", "auth/wrong-password", "auth/invalid-email", "auth/missing-password"].includes(c)) return MISMATCH;
  if (c === "auth/too-many-requests") return "Too many attempts. Please wait a few minutes and try again.";
  if (c === "auth/user-disabled") return "This account has been deactivated. Contact support.";
  if (c === "auth/network-request-failed") return "Cannot reach the server. Check your internet connection.";
  if (c === "auth/operation-not-allowed") return "This sign-in method is not turned on in Firebase yet (Authentication > Sign-in method).";
  if (c === "auth/popup-closed-by-user") return "Google sign-in was cancelled.";
  if (c === "auth/popup-blocked") return "Your browser blocked the Google popup. Allow popups and try again.";
  if (c === "permission-denied") return "That was not allowed. Check your details and try again.";
  return e?.message || "Something went wrong. Try again.";
}

function safeAlias(u) {
  const raw = u?.username || u?.fullName || (u?.email ? String(u.email).split("@")[0] : "") || "";
  const cleaned = String(raw).trim().replace(/\s+/g, " ");
  if (cleaned.length >= 3) return cleaned.slice(0, 40);
  const uid = String(u?.uid || "");
  return `user-${uid ? uid.slice(0, 6) : "000000"}`;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    let offUser = () => {}, offExpert = () => {}, timer;
    const offAuth = onAuthStateChanged(auth, (fb) => {
      offUser(); offExpert(); clearTimeout(timer);
      if (!fb || fb.providerData.some((p) => p.providerId === "phone")) { setUser(null); return; }
      let u = null, ex = null, watching = false;
      const push = () => {
        if (!u) return;
        if (u.active === false) { signOut(auth); return; }
        setUser({
          uid: fb.uid,
          ...u,
          alias: safeAlias({ ...u, uid: fb.uid }),
          whatsapp: u.whatsapp || u.phone || null,
          verification: u.role === "expert" ? (ex?.verification ?? "pending") : null,
          expert: ex,
        });
      };
      offUser = onSnapshot(doc(db, "users", fb.uid), (s) => {
        u = s.exists() ? s.data() : null;
        if (!u) return;
        clearTimeout(timer);
        if (u.role === "expert" && !watching) {
          watching = true;
          offExpert = onSnapshot(doc(db, "experts", fb.uid), (x) => { ex = x.exists() ? x.data() : null; push(); });
        }
        push();
      }, () => setUser(null));
      timer = setTimeout(() => { if (!u) { signOut(auth); setUser(null); } }, 8000);
    });
    return () => { offAuth(); offUser(); offExpert(); clearTimeout(timer); };
  }, []);

  // ✅ FIXED: all portals use toFirebasePw, including expert.
  const login = async (portal, identifier, password, remember) => {
    await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
    const email = portal === "miner" ? minerEmail(identifier) : identifier.trim();
    const secret = toFirebasePw(password);
    const cred = await signInWithEmailAndPassword(auth, email, secret);
    const snap = await getDoc(doc(db, "users", cred.user.uid));
    if (!snap.exists() || snap.data().role !== portal) { await signOut(auth); throw new Error(MISMATCH); }
    if (snap.data().active === false) { await signOut(auth); throw new Error("This account has been deactivated. Contact support."); }
  };

  const loginWithGoogle = async (portal) => {
    if (!["researcher", "investor"].includes(portal)) {
      throw new Error("Google sign-in is only available for researcher and investor accounts.");
    }
    const provider = new GoogleAuthProvider();
    provider.addScope("email");
    provider.addScope("profile");
    const cred = await signInWithPopup(auth, provider);
    const uid = cred.user.uid;
    const snap = await getDoc(doc(db, "users", uid));

    if (!snap.exists()) {
      await setDoc(doc(db, "users", uid), {
        role: portal,
        fullName: cred.user.displayName || "",
        email: cred.user.email || "",
        active: true,
        language: "en",
        createdAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (data.role !== portal) {
        await signOut(auth);
        throw new Error("This Google account is registered for a different portal.");
      }
      if (data.active === false) {
        await signOut(auth);
        throw new Error("This account has been deactivated. Contact support.");
      }
    }
  };

  const register = async (portal, f) => {
    const isExpert = portal === "expert";
    const email = portal === "miner" ? minerEmail(f.username) : f.email.trim();
    const rawPw = isExpert ? f.eia_licence_no.trim() : f.password;
    const cred = await createUserWithEmailAndPassword(auth, email, toFirebasePw(rawPw));
    const uid = cred.user.uid;
    const base = { active: true, language: "en", createdAt: serverTimestamp() };
    const undo = async () => { await deleteDoc(doc(db, "users", uid)).catch(() => {}); await deleteUser(cred.user).catch(() => {}); };
    const phone = f.phone ? normalizePhone(f.phone) : null;
    const whatsapp = f.whatsapp ? normalizePhone(f.whatsapp) : phone;
    try {
      if (portal === "miner") {
        await setDoc(doc(db, "users", uid), { ...base, role: "miner", username: f.username.trim().toLowerCase(), phone, ...(whatsapp ? { whatsapp } : {}) });
      }
      if (portal === "researcher") {
        const p = { institution: f.institution, discipline: f.discipline, interests: f.interests, county: f.county };
        await setDoc(doc(db, "users", uid), { ...base, role: "researcher", fullName: f.full_name.trim(), email, ...(phone ? { phone } : {}), ...(whatsapp ? { whatsapp } : {}), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v)) });
      }
      if (portal === "investor") {
        const p = { organisation: f.organisation, investor_type: f.investor_type, country: f.country };
        await setDoc(doc(db, "users", uid), { ...base, role: "investor", fullName: f.full_name.trim(), email, ...(phone ? { phone } : {}), ...(whatsapp ? { whatsapp } : {}), ...Object.fromEntries(Object.entries(p).filter(([, v]) => v)) });
      }
      if (portal === "expert") {
        const fullName = f.full_name.trim();
        const licenceRaw = f.eia_licence_no.trim();
        await setDoc(doc(db, "users", uid), {
          ...base, role: "expert",
          fullName,
          email,
          phone,
          ...(whatsapp ? { whatsapp } : {}),
          expert_level: f.expert_level || "Associate",
        });
        try {
          await setDoc(doc(db, "licences", licenceKey(licenceRaw)), { uid, createdAt: serverTimestamp() });
        } catch {
          await undo();
          throw new Error("That EIA licence number is already registered.");
        }
        await setDoc(doc(db, "experts", uid), {
          name: fullName,
          firm: "",
          location: f.location.trim(),
          county: f.county.trim(),
          licence: licenceRaw,
          expert_level: f.expert_level || "Associate",
          qualifications: "",
          expertise: "",
          years: null,
          bio: "",
          availability: "available",
          services: [],
          whatsapp: false,
          verification: "pending",
          ratingSum: 0,
          ratingCount: 0,
          createdAt: serverTimestamp(),
        });
      }
    } catch (e) {
      if (!isExpert || !String(e.message).includes("licence")) await undo();
      throw e;
    }
  };

  const updateWhatsApp = async (raw) => {
    const uid = auth.currentUser?.uid;
    if (!uid) throw new Error("You are not signed in.");
    const wa = normalizePhone(raw);
    if (!wa || wa.length < 8) throw new Error("Enter a valid WhatsApp number with country code.");
    await updateDoc(doc(db, "users", uid), { whatsapp: wa });
    return wa;
  };

  const sendEmailReset = (email) => sendPasswordResetEmail(auth, email.trim());
  const logout = () => signOut(auth);

  return (
    <Ctx.Provider value={{ user, login, register, logout, sendEmailReset, loginWithGoogle, updateWhatsApp }}>
      {children}
    </Ctx.Provider>
  );
}