import { useState } from "react";
import { Link } from "react-router-dom";
import { addDoc, collection, deleteDoc, doc, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import Backdrop from "../components/Backdrop.jsx";
import { db } from "../lib/firebase.js";
import { audit } from "../lib/admin.js";
import { useAuth } from "../lib/auth.jsx";
import { MAP_KINDS, friendly, newest, useQ } from "../lib/data.js";

function AdminMap() {
  const { user } = useAuth(); const [err, setErr] = useState("");
  const { data, error } = useQ(() => query(collection(db, "map_points_private"), where("status", "==", "pending")), []);
  // approving only changes the status; a Cloud Function then publishes a rounded (approximate) copy to the public map
  const decide = async (id, status) => { try { await updateDoc(doc(db, "map_points_private", id), { status }); audit(user, `map_${status}`, `point ${id}`); } catch (e) { setErr(friendly(e)); } };
  const rows = [...(data || [])].sort(newest);
  return (
    <div className="space-y-3"><h2 className="font-display text-2xl font-extrabold text-goldhi shadow-text">Map points awaiting review</h2>
      {(err || error) && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>}
      {data && !rows.length && <p className="panel">Nothing waiting.</p>}
      {rows.map((p) => <div key={p.id} className="panel space-y-2 py-4 sm:py-4"><b>{p.title}</b> <span className="text-sm text-moss">{MAP_KINDS[p.kind]} · {p.lat.toFixed(5)}, {p.lon.toFixed(5)}</span>
        {p.description && <p className="text-sm">{p.description}</p>}
        <div className="flex gap-2"><button onClick={() => decide(p.id, "approved")} className="btn btn-gold">Approve</button><button onClick={() => decide(p.id, "rejected")} className="btn bg-white/15 glow">Reject</button></div></div>)}</div>
  );
}

export default function AdminContent() {
  const { user } = useAuth(); const blank = { title: "", issuer: "", category: "", url: "https://", summary: "" };
  const [f, setF] = useState(blank); const [err, setErr] = useState("");
  const res = useQ(() => collection(db, "resources"), []);
  const add = async (e) => {
    e.preventDefault(); if (!f.url.startsWith("https://")) return setErr("The link must start with https://");
    try { await addDoc(collection(db, "resources"), { title: f.title.trim(), issuer: f.issuer.trim(), category: f.category.trim(), url: f.url.trim(), summary: f.summary.trim() || null, createdAt: serverTimestamp() }); audit(user, "resource_add", f.title); setF(blank); setErr(""); }
    catch (x) { setErr(friendly(x)); }
  };
  const del = (r) => deleteDoc(doc(db, "resources", r.id)).then(() => audit(user, "resource_delete", r.id)).catch((x) => setErr(friendly(x)));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <Backdrop src="/images/expert-bg.jpg" tint={0.35}>
      <header className="sticky top-0 z-30 border-b border-gold/30 bg-canopy/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <span className="font-display text-lg font-extrabold text-goldhi">Research library content</span><Link to="/admin" className="glow font-semibold">Expert verification</Link></div></header>
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <form onSubmit={add} className="panel space-y-3"><h1 className="font-display text-2xl font-extrabold text-goldhi">Add a source</h1>
          <p className="text-sm text-moss">Only add papers and documents you have opened and checked. The link must start with https://.</p>
          {[["title", "Title"], ["issuer", "Author or issuing institution"], ["category", "Category (for example Paper, Report, Law)"], ["url", "Link"], ["summary", "Short summary (optional)"]].map(([k, l]) => (
            <div key={k}><label htmlFor={`r${k}`} className="label">{l}</label><input id={`r${k}`} className="field" required={k !== "summary"} value={f[k]} onChange={set(k)} /></div>))}
          {err && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>}<button className="btn btn-gold">Publish</button></form>
        <div className="space-y-3">{[...(res.data || [])].sort(newest).map((r) => <div key={r.id} className="panel flex items-center justify-between gap-3 py-3 sm:py-3"><span>{r.title}</span><button onClick={() => del(r)} className="btn bg-white/15 glow">Remove</button></div>)}</div>
        <AdminMap />
      </main>
    </Backdrop>
  );
}
