import { useState } from "react";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";

export default function AddInvestment({ onDone }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const [f, setF] = useState({ projectName: "", mineral: "", location: "", lat: "", lon: "", stage: "preliminary", investedAmount: "", currency: "KES" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try {
      await addDoc(collection(db, "investments"), {
        ownerId: user.uid,
        projectName: f.projectName.trim(),
        mineral: f.mineral.trim(),
        location: f.location.trim(),
        lat: parseFloat(f.lat),
        lon: parseFloat(f.lon),
        stage: f.stage,
        investedAmount: parseFloat(f.investedAmount) || 0,
        currency: f.currency,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setF({ projectName: "", mineral: "", location: "", lat: "", lon: "", stage: "preliminary", investedAmount: "", currency: "KES" });
      onDone?.();
    } catch (x) { setErr(x.message); }
    finally { setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="panel space-y-3">
      <h2 className="font-display text-xl font-semibold text-goldhi">{t("Add investment")}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div><label className="label">{t("Project name")}</label><input required className="field" value={f.projectName} onChange={(e) => setF({ ...f, projectName: e.target.value })} /></div>
        <div><label className="label">{t("Mineral")}</label><input required className="field" value={f.mineral} onChange={(e) => setF({ ...f, mineral: e.target.value })} /></div>
        <div><label className="label">{t("Location")}</label><input required className="field" value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></div>
        <div><label className="label">{t("Stage")}</label>
          <select className="field" value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value })}>
            <option value="preliminary">{t("Preliminary")}</option>
            <option value="in_production">{t("In production")}</option>
            <option value="suspended">{t("Suspended")}</option>
            <option value="closed">{t("Closed")}</option>
          </select>
        </div>
        <div><label className="label">{t("Latitude")}</label><input required type="number" step="any" className="field" value={f.lat} onChange={(e) => setF({ ...f, lat: e.target.value })} /></div>
        <div><label className="label">{t("Longitude")}</label><input required type="number" step="any" className="field" value={f.lon} onChange={(e) => setF({ ...f, lon: e.target.value })} /></div>
        <div><label className="label">{t("Invested amount")}</label><input required type="number" className="field" value={f.investedAmount} onChange={(e) => setF({ ...f, investedAmount: e.target.value })} /></div>
        <div><label className="label">{t("Currency")}</label><input className="field" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value })} /></div>
      </div>
      {err && <p className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>}
      <button className="btn btn-gold" disabled={busy}>{busy ? t("Please wait…") : t("Add investment")}</button>
    </form>
  );
}