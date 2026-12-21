import { useState } from "react";
import { addDoc, collection, deleteDoc, doc, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import { friendly, useQ } from "../lib/data.js";

const ST = { planned: "Planned", in_progress: "In progress", done: "Done" };
const today = () => new Date().toISOString().slice(0, 10);
const blank = () => ({ activity: "", description: "", area: "", status: "planned", activityDate: today() });

export default function RehabLog() {
  const { user } = useAuth(); const { t } = useI18n();
  const [f, setF] = useState(blank()); const [err, setErr] = useState("");
  const { data, error } = useQ(() => query(collection(db, "rehab"), where("userId", "==", user.uid)), [user.uid]);
  const rows = [...(data || [])].sort((a, b) => String(b.activityDate).localeCompare(String(a.activityDate)));

  const add = async (e) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, "rehab"), {
        userId: user.uid, activity: f.activity.trim(), description: f.description.trim() || null,
        area: f.area.trim() || null, status: f.status, activityDate: f.activityDate, createdAt: serverTimestamp(),
      });
      setF(blank()); setErr("");
    } catch (x) { setErr(friendly(x)); }
  };
  const move = (id, status) => updateDoc(doc(db, "rehab", id), { status }).catch((x) => setErr(friendly(x)));
  const del = (id) => { if (window.confirm(t("Delete this record?"))) deleteDoc(doc(db, "rehab", id)).catch((x) => setErr(friendly(x))); };
  const done = rows.filter((r) => r.status === "done").length;

  return (
    <section className="pop space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Rehabilitation log")}</h1>
      <p className="max-w-3xl">{t("Record what you do to restore the land: refilling pits, fencing, replanting, erosion control. A written record helps you plan, and helps when you speak to NEMA or an EIA expert. Only you can see it.")}</p>
      <form onSubmit={add} className="panel space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div><label htmlFor="ra" className="label">{t("What was done or planned?")}</label><input id="ra" required minLength={3} maxLength={120} className="field" value={f.activity} onChange={(e) => setF({ ...f, activity: e.target.value })} placeholder={t("Refilled the old pit")} /></div>
          <div><label htmlFor="rd" className="label">{t("Date")}</label><input id="rd" type="date" required className="field" value={f.activityDate} onChange={(e) => setF({ ...f, activityDate: e.target.value })} /></div>
          <div><label htmlFor="rr" className="label">{t("Area (optional)")}</label><input id="rr" maxLength={120} className="field" value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder={t("North pit")} /></div>
          <div><label htmlFor="rs" className="label">{t("Status")}</label><select id="rs" className="field" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>{Object.entries(ST).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></div>
        </div>
        <div><label htmlFor="rn" className="label">{t("Notes (optional)")}</label><textarea id="rn" rows={3} maxLength={1500} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        {(err || error) && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>}
        <button className="btn btn-gold">{t("Add to log")}</button>
      </form>
      {data && <p className="text-moss">{done} {t("of")} {rows.length} {t("activities done")}</p>}
      {data && !rows.length && <p className="panel">{t("No records yet.")}</p>}
      <div className="space-y-3">
        {rows.map((r) => (
          <article key={r.id} className="panel pop py-4 sm:py-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-goldhi">{r.activity}</h2>
              <span className="text-sm text-moss">{r.activityDate}{r.area && ` · ${r.area}`}</span>
            </div>
            {r.description && <p className="mt-1 whitespace-pre-wrap text-sm">{r.description}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(ST).map(([k, v]) => (
                <button key={k} onClick={() => move(r.id, k)} aria-pressed={r.status === k} className={`rounded-full px-3 py-1 text-sm font-semibold transition ${r.status === k ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}>{t(v)}</button>
              ))}
              <button onClick={() => del(r.id)} className="glow ml-auto text-sm font-semibold">{t("Delete")}</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}