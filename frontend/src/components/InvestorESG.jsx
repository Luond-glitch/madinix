import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function scoreInvestment(inv, mapPoints = [], rehab = []) {
  const nearbyIncidents = mapPoints.filter((p) => {
    if (p.kind !== "incident" && p.kind !== "water_pollution" && p.kind !== "land_degradation") return false;
    if (!p.lat || !p.lon || !inv.lat || !inv.lon) return false;
    return haversineKm(inv.lat, inv.lon, p.lat, p.lon) <= 5;
  });
  const projectRehab = rehab.filter(
    (r) =>
      r.area &&
      inv.location &&
      r.area.toLowerCase().includes(inv.location.toLowerCase().split(" ")[0])
  );
  let esgScore = 100;
  esgScore -= nearbyIncidents.length * 8;
  if (inv.stage === "suspended") esgScore -= 20;
  if (inv.stage === "preliminary") esgScore -= 5;
  if (projectRehab.length === 0) esgScore -= 10;
  if (projectRehab.some((r) => r.status === "done")) esgScore += 5;
  esgScore = Math.max(0, Math.min(100, esgScore));
  const eiaStatus =
    inv.stage === "suspended" ? "Expired" : inv.stage === "preliminary" ? "Pending" : "Valid";
  return {
    project: inv.projectName,
    eia: eiaStatus,
    incidents: nearbyIncidents.length,
    rehab:
      projectRehab.length === 0
        ? "Not started"
        : projectRehab.some((r) => r.status === "done")
        ? "Done"
        : "In progress",
    score: esgScore,
  };
}

export default function InvestorESG() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [investments, setInvestments] = useState([]);
  const [mapPoints, setMapPoints] = useState([]);
  const [rehab, setRehab] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, "investments"), where("ownerId", "==", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setInvestments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, [user?.uid]);

  useEffect(() => {
    if (!investments.length) return;
    const unsub = onSnapshot(collection(db, "map_points"), (snap) => {
      setMapPoints(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [investments.length]);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, "rehab"), where("userId", "==", user.uid));
    const unsub = onSnapshot(q, (snap) => {
      setRehab(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    });
    return () => unsub();
  }, [user?.uid]);

  if (loading) return <p className="panel">{t("Loading…")}</p>;
  const rows = investments.map((inv) => scoreInvestment(inv, mapPoints, rehab));

  return (
    <section className="pop space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">
        {t("ESG & Compliance")}
      </h1>
      <p className="max-w-3xl text-moss">
        {t("Environmental, social and governance indicators for your mining investments.")}
      </p>
      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-goldhi">
            <tr>
              <th className="py-2 pr-4">{t("Project")}</th>
              <th className="py-2 pr-4">{t("EIA status")}</th>
              <th className="py-2 pr-4">{t("Reported incidents")}</th>
              <th className="py-2 pr-4">{t("Rehabilitation")}</th>
              <th className="py-2 pr-4">{t("ESG score")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={5} className="py-4 text-moss">{t("No investments to evaluate yet.")}</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.project} className="border-t border-white/10">
                <td className="py-2 pr-4">{t(r.project)}</td>
                <td className="py-2 pr-4">
                  <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${r.eia === "Valid" ? "bg-green-600 text-white" : "bg-yellow-500 text-canopy"}`}>
                    {t(r.eia)}
                  </span>
                </td>
                <td className="py-2 pr-4">{r.incidents}</td>
                <td className="py-2 pr-4">{t(r.rehab)}</td>
                <td className="py-2 pr-4 font-semibold text-goldhi">{r.score}/100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="panel">
        <h2 className="font-display text-xl font-semibold text-goldhi">{t("How ESG is scored")}</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-moss">
          <li>{t("EIA licence status and renewal history.")}</li>
          <li>{t("Community-reported environmental incidents within 5km on the MADINIX map.")}</li>
          <li>{t("Rehabilitation records and restoration progress.")}</li>
          <li>{t("Project stage (preliminary/suspended reduce score).")}</li>
        </ul>
      </div>
    </section>
  );
}