import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import AddInvestment from "./AddInvestment.jsx";

export default function InvestorInvestments() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [investments, setInvestments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.uid) return;
    const q = query(collection(db, "investments"), where("ownerId", "==", user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        setInvestments(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [user?.uid]);

  if (loading) return <p className="panel">{t("Loading…")}</p>;

  const totalInvested = investments.reduce((s, i) => s + (i.investedAmount || 0), 0);
  const compliant = investments.filter(
    (i) => i.stage !== "suspended" && i.stage !== "closed"
  ).length;

  return (
    <section className="pop space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">
        {t("My Investments")}
      </h1>
      <p className="max-w-3xl text-moss">
        {t("Track your mining investments, their compliance status and ESG performance.")}
      </p>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="panel">
          <p className="text-sm text-moss">{t("Active projects")}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-goldhi">
            {investments.length}
          </p>
        </div>
        <div className="panel">
          <p className="text-sm text-moss">{t("Total invested")}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-goldhi">
            {totalInvested.toLocaleString()} {t("KES")}
          </p>
        </div>
        <div className="panel">
          <p className="text-sm text-moss">{t("Compliant")}</p>
          <p className="mt-1 font-display text-3xl font-extrabold text-goldhi">
            {compliant}
          </p>
        </div>
      </div>

      {investments.length === 0 && (
        <p className="panel text-moss">
          {t("No investments yet. Add your first project to begin tracking.")}
        </p>
      )}

      <div className="space-y-3">
        {investments.map((inv) => (
          <article key={inv.id} className="panel">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-goldhi">
                  {inv.projectName}
                </h2>
                <p className="text-sm text-moss">
                  {t(inv.mineral)} · {inv.location}
                </p>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  inv.stage === "in_production"
                    ? "bg-green-600 text-white"
                    : inv.stage === "suspended"
                    ? "bg-red-600 text-white"
                    : "bg-yellow-500 text-canopy"
                }`}
              >
                {t(inv.stage)}
              </span>
            </div>
            <dl className="mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
              <div>
                <dt className="inline font-semibold text-goldhi">
                  {t("Invested")}:{" "}
                </dt>
                <dd className="inline">
                  {inv.investedAmount?.toLocaleString()} {inv.currency}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold text-goldhi">
                  {t("Stage")}:{" "}
                </dt>
                <dd className="inline">{t(inv.stage)}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-goldhi">
                  {t("Coordinates")}:{" "}
                </dt>
                <dd className="inline">
                  {inv.lat?.toFixed(4)}, {inv.lon?.toFixed(4)}
                </dd>
              </div>
            </dl>
          </article>
        ))}
      </div>

      <AddInvestment onDone={() => {}} />
    </section>
  );
}