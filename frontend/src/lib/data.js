import { useEffect, useState } from "react";
import { onSnapshot } from "firebase/firestore";

export const friendly = (e) => {
  const m = { "permission-denied": "Submitted", unavailable: "Cannot reach the site. Check your internet connection.",
    unauthenticated: "Please sign in again.", "resource-exhausted": "Too many requests. Please wait a minute.", "not-found": "Not found.", "failed-precondition": e?.message || "Not allowed right now.", internal: "The service is temporarily unavailable. Try again in a moment.", "deadline-exceeded": "That took too long. Try again." };
  return m[e?.code?.replace("functions/", "")] || e?.message || "Something went wrong. Try again.";
};
export const toDate = (v) => (v?.toDate ? v.toDate() : v ? new Date(v) : null);
export const fmtDate = (v) => { const d = toDate(v); return d ? d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""; };
export const newest = (a, b) => (toDate(b.createdAt)?.getTime() || 0) - (toDate(a.createdAt)?.getTime() || 0);
export const PHONE_IN_TEXT = /\d[\d\s-]{7,}\d/;   // privacy: no phone numbers in public posts

// Live query: re-renders when the data changes. factory() returns a Firestore query, or null to wait.
export function useQ(factory, deps = []) {
  const [s, set] = useState({ data: null, error: "" });
  useEffect(() => {
    set({ data: null, error: "" });
    let q; try { q = factory(); } catch (e) { set({ data: null, error: friendly(e) }); return undefined; }
    if (!q) return undefined;
    return onSnapshot(q, (snap) => set({ data: snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })), error: "" }),
      (e) => set({ data: null, error: friendly(e) }));
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return s;
}

// Live single document. data is undefined while loading, null when the document does not exist.
export function useDocLive(factory, deps = []) {
  const [s, set] = useState({ data: undefined, error: "" });
  useEffect(() => {
    set({ data: undefined, error: "" });
    let r; try { r = factory(); } catch (e) { set({ data: null, error: friendly(e) }); return undefined; }
    if (!r) return undefined;
    return onSnapshot(r, (d) => set({ data: d.exists() ? { id: d.id, ...d.data({ serverTimestamps: "estimate" }) } : null, error: "" }), (e) => set({ data: null, error: friendly(e) }));
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return s;
}

export const SERVICES = ["I want to start mineral mining", "Environmental Impact Assessment", "Environmental compliance guidance", "Mine rehabilitation",
  "Environmental auditing", "Waste management advice", "Water quality assessment", "Other"];
export const EXPERT_SERVICES = ["Environmental Impact Assessment", "Environmental audits", "Environmental management plans", "Environmental compliance assessments",
  "Environmental monitoring", "Mine rehabilitation planning", "Waste management consultancy", "Water quality assessment", "Environmental training", "Community environmental education"];
export const STORY_CATS = ["Personal experience", "Research finding", "Environmental observation", "Community challenge", "Success story", "Rehabilitation experience", "Lesson learned"];
export const THREAD_TOPICS = ["General", "Research question", "Field methods", "Policy and law", "Rehabilitation", "Water and soil", "Collaboration"];
export const MAP_KINDS = { 
  abandoned_pit: "Abandoned mining pit", 
  incident: "Environmental incident", 
  rehabilitation: "Rehabilitation site",
  active_mining: "Active mineral mining",
  conservation: "Community environment conservation",
  water_pollution: "Water pollution",
  land_degradation: "Land degradation"
};