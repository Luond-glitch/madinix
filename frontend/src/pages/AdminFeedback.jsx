import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { fmt, markFeedbackRead, ui, watchFeedback } from "../lib/community.js";

export default function AdminFeedback() {
  const [rows, setRows] = useState([]);
  const [filter, setFilter] = useState("all");

  useEffect(() => watchFeedback(setRows), []);

  const avg = useMemo(() => (rows.length ? (rows.reduce((s, r) => s + r.rating, 0) / rows.length).toFixed(1) : "–"), [rows]);
  const shown = rows.filter((r) => (filter === "all" ? true : filter === "unread" ? !r.read : r.rating <= 2));

  return (
    <div className="min-h-screen bg-canopy p-4 text-white sm:p-8">
      <div className="mx-auto max-w-4xl">
        <Link to="/admin" className="text-goldhi underline">← Admin dashboard</Link>
        <h1 className="mt-3 font-display text-3xl font-extrabold text-goldhi">User ratings and feedback</h1>
        <p className="mt-1 text-white/70">
          {rows.length} ratings · average {avg} / 5 · {rows.filter((r) => !r.read).length} unread
        </p>

        <div className="my-4 flex flex-wrap gap-2">
          {[["all", "All"], ["unread", "Unread"], ["low", "Low ratings (1–2)"]].map(([k, t]) => (
            <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}
                    className={`${ui.tab} ${filter === k ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 hover:bg-white/20"}`}>
              {t}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          {shown.map((r) => (
            <article key={r.id} className={`panel ${r.read ? "opacity-70" : ""}`}>
              <span className="text-xl text-goldhi" role="img" aria-label={`${r.rating} out of 5 stars`}>
                {"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}
              </span>{" "}
              <span className="text-sm text-white/60">{r.userName} · {r.portal} · {fmt(r.createdAt)}</span>
              <p className="mt-2 whitespace-pre-wrap">{r.message || <em className="text-white/50">No message</em>}</p>
              <p className="mt-1 text-sm text-white/60">Instant reply sent: {r.autoReply}</p>
              <button className={`${ui.ghost} mt-3 !py-1.5 text-sm`} onClick={() => markFeedbackRead(r.id, !r.read)}>
                {r.read ? "Mark unread" : "Mark as read"}
              </button>
            </article>
          ))}
          {shown.length === 0 && <p className="text-white/70">No feedback yet.</p>}
        </div>
      </div>
    </div>
  );
}
