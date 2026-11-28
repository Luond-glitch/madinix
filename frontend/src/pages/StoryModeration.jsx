import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, doc, getCountFromServer, updateDoc } from "firebase/firestore";
import Backdrop from "../components/Backdrop.jsx";
import { db } from "../lib/firebase.js";
import { audit } from "../lib/admin.js";
import { useAuth } from "../lib/auth.jsx";
import { friendly, newest, useQ } from "../lib/data.js";

const TABS = ["pending", "approved", "rejected", "all"];

function Reports({ id }) {
  const [n, setN] = useState(0);
  useEffect(() => { getCountFromServer(collection(db, "stories", id, "reports")).then((s) => setN(s.data().count)).catch(() => {}); }, [id]);
  return n > 0 ? <> · {n} report(s)</> : null;
}

export default function StoryModeration() {
  const { user } = useAuth(); const [tab, setTab] = useState("pending"); const [err, setErr] = useState(""); const [note, setNote] = useState({});
  const st = useQ(() => collection(db, "stories"), []);
  const us = useQ(() => collection(db, "users"), []);   // moderators may see the real author of anonymous stories
  const names = Object.fromEntries((us.data || []).map((u) => [u.id, u.username || u.fullName]));
  const rows = [...(st.data || [])].sort(newest).filter((s) => tab === "all" || s.status === tab);
  const decide = async (s, status) => { try { await updateDoc(doc(db, "stories", s.id), { status, moderatorNote: note[s.id] || null }); audit(user, `story_${status}`, `story ${s.id}`); } catch (e) { setErr(friendly(e)); } };
  return (
    <Backdrop src="/images/expert-bg.jpg" tint={0.35}>
      <header className="sticky top-0 z-30 border-b border-gold/30 bg-canopy/90 backdrop-blur"><div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <span className="font-display text-lg font-extrabold text-goldhi">Story moderation</span><Link to="/admin" className="glow font-semibold">Expert verification</Link></div></header>
      <main className="mx-auto max-w-6xl px-4 py-6">
        <p className="text-moss">Reject allegations against named people or institutions, personal contact details and unverified claims. Anonymous authors are shown to you only.</p>
        <div role="tablist" className="mt-4 flex flex-wrap gap-2">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
          className={`rounded-full px-4 py-2 font-semibold capitalize transition ${tab === t ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}>{t}</button>)}</div>
        {(err || st.error) && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{err || st.error}</p>}
        {st.data && !rows.length && <p className="panel mt-4">Nothing here.</p>}
        <div className="mt-4 space-y-4">{rows.map((s) => (
          <article key={s.id} className="panel pop">
            <h2 className="font-display text-xl font-semibold text-goldhi">{s.title}</h2>
            <p className="text-sm text-moss">{s.category} · author: {names[s.authorId] || s.authorId}{s.anonymous && " (shown as Anonymous)"} · {s.status}<Reports id={s.id} /></p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{s.body}</p>
            <div className="mt-3 flex flex-wrap items-end gap-3">
              <div className="min-w-[200px] flex-1"><label htmlFor={`n${s.id}`} className="label">Note to author (optional)</label><input id={`n${s.id}`} className="field" maxLength={500} value={note[s.id] ?? ""} onChange={(e) => setNote({ ...note, [s.id]: e.target.value })} /></div>
              {s.status !== "approved" && <button onClick={() => decide(s, "approved")} className="btn btn-gold">Approve</button>}
              {s.status !== "rejected" && <button onClick={() => decide(s, "rejected")} className="btn bg-white/15 glow">Reject</button>}
            </div></article>))}</div>
      </main>
    </Backdrop>
  );
}
