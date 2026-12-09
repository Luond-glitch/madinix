// Firestore helpers for: (1) user suggestions that an admin approves, (2) one-time site rating.
import {
    addDoc, collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, where,
  } from "firebase/firestore";
  import { db } from "./firebase.js";
  
  export const CATEGORIES = [
    { value: "law", label: "Law or regulation" },
    { value: "safety", label: "Safety guideline" },
    { value: "health", label: "Health / rehabilitation" },
    { value: "training", label: "Training or education" },
    { value: "expert", label: "Expert or organisation" },
    { value: "other", label: "Other" },
  ];
  
  // Tailwind class strings that match your gold / canopy theme
  export const ui = {
    btn: "rounded-lg bg-gradient-to-b from-goldhi to-gold px-5 py-2.5 font-bold text-canopy shadow disabled:cursor-not-allowed disabled:opacity-50",
    ghost: "rounded-lg bg-white/10 px-5 py-2.5 font-semibold text-white transition hover:bg-white/20 disabled:opacity-50",
    danger: "rounded-lg bg-red-700 px-5 py-2.5 font-bold text-white disabled:opacity-50",
    label: "mt-4 block font-semibold text-goldhi",
    tab: "rounded-full px-4 py-1.5 text-sm font-semibold transition",
  };
  export const BADGE = {
    pending: "bg-white/20 text-goldhi",
    approved: "bg-gradient-to-b from-goldhi to-gold text-canopy",
    rejected: "bg-red-200 text-red-900",
  };
  
  export const fmt = (ts) => (ts?.toDate ? ts.toDate().toLocaleString() : "just now");
  export const nameOf = (u) => u?.fullName || u?.username || u?.email || "NexMine user";
  const rowsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const onErr = (e) => console.error("Firestore:", e);
  
  /* ---------------------------------------------------------- suggestions */
  export function submitSuggestion(f, user) {
    return addDoc(collection(db, "suggestions"), {
      title: f.title.trim(),
      category: f.category,
      description: f.description.trim(),
      reference: f.reference.trim(),          // Act name / section / link
      county: f.county.trim(),
      anonymous: !!f.anonymous,
      userId: user.uid,
      userName: f.anonymous ? "Anonymous" : nameOf(user),
      userRole: user.role || "",
      status: "pending",                      // pending | approved | rejected
      adminNote: "",
      createdAt: serverTimestamp(),
    });
  }
  
  export function watchMySuggestions(uid, cb) {
    return onSnapshot(query(collection(db, "suggestions"), where("userId", "==", uid)), (snap) =>
      cb(rowsOf(snap).sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0))), onErr);
  }
  
  export function watchAllSuggestions(cb) {
    return onSnapshot(query(collection(db, "suggestions"), orderBy("createdAt", "desc")),
      (snap) => cb(rowsOf(snap)), onErr);
  }
  
  /** Admin decision. Approved items are also copied to `library_additions`, which Library.jsx can show. */
  export async function reviewSuggestion(s, status, adminNote, admin) {
    await updateDoc(doc(db, "suggestions", s.id), {
      status, adminNote: adminNote || "",
      reviewedBy: nameOf(admin), reviewedAt: serverTimestamp(),
    });
    if (status === "approved") {
      await addDoc(collection(db, "library_additions"), {
        suggestionId: s.id, title: s.title, category: s.category, description: s.description,
        reference: s.reference, county: s.county, approvedAt: serverTimestamp(),
      });
    }
  }
  
  export function watchApprovedAdditions(cb) {
    return onSnapshot(query(collection(db, "library_additions"), orderBy("approvedAt", "desc")),
      (snap) => cb(rowsOf(snap)), onErr);
  }
  
  /* --------------------------------------------- one-time rating (feedback) */
  // One document per user: feedback/{uid}. Its existence means "already rated",
  // so the pop-up never appears again - on any device, after any future login.
  const ratedKey = (uid) => `nx_rated_${uid}`;
  const remember = (uid) => { try { localStorage.setItem(ratedKey(uid), "1"); } catch { /* private mode */ } };
  
  export async function hasRated(uid) {
    try { if (localStorage.getItem(ratedKey(uid))) return true; } catch { /* ignore */ }
    try {
      if ((await getDoc(doc(db, "feedback", uid))).exists()) { remember(uid); return true; }
    } catch (e) { console.error("hasRated:", e); }
    return false;
  }
  
  /** Instant, friendly reply shown right after the user submits (no server needed). */
  export function instantReply(rating, message = "") {
    const m = message.toLowerCase();
    const opener = rating >= 4 ? "Thank you so much for the kind rating!"
      : rating === 3 ? "Thanks for your honest feedback."
      : "We're sorry Madinix let you down today, and thank you for telling us.";
    const topics = [
      [/slow|lag|loading|delay/, "We've noted the speed problem and passed it to the team."],
      [/login|log in|sign in|password|otp|code/, "Sign-in problems are flagged as high priority for our team."],
      [/swahili|luo|language|translat/, "Language support matters to us; your comment goes to the translation team."],
      [/error|bug|crash|not working|broken|fail/, "We've logged the problem so our team can fix it."],
      [/expert|eia|consult|licen[cs]e/, "Your comment about our experts has been shared with the team."],
      [/\blaw|\bact\b|regulation|policy|rights/, "If a law or rule is missing, use “Suggest a Law” on your dashboard."],
    ];
    const hit = topics.find(([re]) => re.test(m));
    const closer = message.trim()
      ? hit ? hit[1] : "Your message has been sent to the team"
      : "If you'd like to add details next time, we'll appreciate";
    return `${opener} ${closer}`;
  }
  
  export async function submitFeedback({ rating, message, portal }, user) {
    if (!(rating >= 1 && rating <= 5)) throw new Error("rating required");
    const reply = instantReply(rating, message);
    await setDoc(doc(db, "feedback", user.uid), {      // setDoc on an existing id is blocked by the rules
      rating, message: (message || "").trim().slice(0, 1000), portal: portal || user.role || "user",
      userId: user.uid, userName: nameOf(user), autoReply: reply, read: false, createdAt: serverTimestamp(),
    });
    remember(user.uid);
    return reply;
  }
  
  export function watchFeedback(cb) {
    return onSnapshot(query(collection(db, "feedback"), orderBy("createdAt", "desc")),
      (snap) => cb(rowsOf(snap)), onErr);
  }
  
  export const markFeedbackRead = (id, read = true) => updateDoc(doc(db, "feedback", id), { read });
  