import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../lib/auth.jsx";
import { BADGE, CATEGORIES, fmt, reviewSuggestion, ui, watchAllSuggestions } from "../lib/community.js";

const label = (v) => CATEGORIES.find((c) => c.value === v)?.label || v;

export default function AdminSuggestions() {
  const { user: admin } = useAuth();
  const [rows, setRows] = useState([]);
  const [tab, setTab] = useState("pending");
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState(null);

  useEffect(() => watchAllSuggestions(setRows), []);

  const count = (s) => rows.filter((r) => r.status === s).length;
  const shown = rows.filter((r) => tab === "all" || r.status === tab);

  async function decide(r, status) {
    setBusy(r.id);
    try { await reviewSuggestion(r, status, notes[r.id], admin); }
    catch (e) { console.error(e); alert("Could not save the decision. Check the Firestore rules for suggestions."); }
    finally { setBusy(null); }
  }

  return (
    <div className="min-h-screen bg-canopy p-4 text-white sm:p-8">
      <div className="mx-auto max-w-4xl">
        <Link to="/admin" className="text-goldhi underline">← Admin dashboard</Link>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-goldhi">User suggestions</h1>

        <div className="my-4 flex flex-wrap gap-2">
          {["pending", "approved", "rejected", "all"].map((t) => (
            <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}
                    className={`${ui.tab} ${tab === t ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 hover:bg-white/20"}`}>
              {t[0].toUpperCase() + t.slice(1)}{t !== "all" ? ` (${count(t)})` : ""}
            </button>
          ))}
        </div>

        {shown.length === 0 && <p className="text-white/70">Nothing here.</p>}
        <div className="space-y-4">
          {shown.map((r) => (
            <article key={r.id} className="panel">
              <div>
                <strong className="text-lg">{r.title}</strong>{" "}
                <span className={`ml-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${BADGE[r.status]}`}>{r.status}</span>
              </div>
              <p className="text-sm text-white/60">
                {label(r.category)} · {r.userName}{r.userRole ? ` (${r.userRole})` : ""} · {fmt(r.createdAt)}{r.county ? ` · ${r.county}` : ""}
              </p>
              <p className="mt-2 whitespace-pre-wrap">{r.description}</p>
              {r.reference && <p className="mt-1 text-sm text-goldhi">Source: {r.reference}</p>}

              {r.status === "pending" ? (
                <>
                  <textarea className="field mt-3 w-full" rows={2} placeholder="Note to the user (optional)"
                            value={notes[r.id] || ""} onChange={(e) => setNotes({ ...notes, [r.id]: e.target.value })} />
                  <div className="mt-3 flex gap-2">
                    <button className={ui.btn} disabled={busy === r.id} onClick={() => decide(r, "approved")}>Approve</button>
                    <button className={ui.danger} disabled={busy === r.id} onClick={() => decide(r, "rejected")}>Reject</button>
                  </div>
                </>
              ) : (
                <p className="mt-2 text-sm text-white/60">Reviewed by {r.reviewedBy || "admin"}{r.adminNote ? ` — “${r.adminNote}”` : ""}</p>
              )}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
