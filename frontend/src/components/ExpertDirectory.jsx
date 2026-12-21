import { useState } from "react";
import { collection, query, where } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useQ } from "../lib/data.js";
import { useI18n } from "../lib/i18n.jsx";

export default function ExpertDirectory({ onRequest }) {
  const { t } = useI18n();
  const [cty, setCty] = useState("");
  const { data: list, error } = useQ(
    () => query(collection(db, "experts"), where("verification", "==", "verified")),
    []
  );
  const shown = (list || []).filter((x) => !cty || x.county === cty);

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Find an EIA expert")}</h1>
      <p className="mt-1 text-moss">{t("Only experts whose EIA licence has been verified appear here.")}</p>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{error}</p>}
      {list && !list.length && <p className="panel mt-4">{t("No verified experts yet. Check back soon.")}</p>}

      <div className="mt-4">
        <label htmlFor="cty" className="label">{t("Filter by county")}</label>
        <select id="cty" className="field max-w-xs" value={cty} onChange={(e) => setCty(e.target.value)}>
          <option value="">{t("All counties")}</option>
          {[...new Set((list || []).map((x) => x.county))].sort().map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {shown.map((e, i) => {
          const rating = e.ratingCount > 0 ? (e.ratingSum / e.ratingCount).toFixed(1) : null;
          return (
            <article key={e.id} className="panel pop transition duration-300 hover:-translate-y-1 hover:border-goldhi" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-xl font-semibold glow">{e.name}</h2>
                <span className="rounded-full bg-gold px-2.5 py-0.5 text-xs font-bold text-canopy">{t("Verified")}</span>
              </div>
              {e.firm && <p className="text-moss">{e.firm}</p>}
              {e.bio && <p className="mt-1 text-sm">{e.bio}</p>}
              <dl className="mt-3 space-y-1 text-sm">
                {e.expert_level && <div><dt className="inline font-semibold text-goldhi">{t("Level")}: </dt><dd className="inline">{e.expert_level}</dd></div>}
                <div><dt className="inline font-semibold text-goldhi">{t("Location")}: </dt><dd className="inline">{e.location}, {e.county}</dd></div>
                {rating && <div><dt className="inline font-semibold text-goldhi">{t("Rating")}: </dt><dd className="inline">{rating} / 5 ({e.ratingCount})</dd></div>}
                {e.availability && <div><dt className="inline font-semibold text-goldhi">{t("Availability")}: </dt><dd className="inline capitalize">{t(e.availability)}</dd></div>}
                {e.services?.length > 0 && <div><dt className="inline font-semibold text-goldhi">{t("Services")}: </dt><dd className="inline">{e.services.map((s) => t(s)).join(", ")}</dd></div>}
                {e.expertise && <div><dt className="inline font-semibold text-goldhi">{t("Expertise")}: </dt><dd className="inline">{e.expertise}</dd></div>}
              </dl>
              <button onClick={() => onRequest(e)} className="btn btn-gold mt-4">{t("Request consultation")}</button>
              <p className="mt-2 text-xs text-white/60">{t("Private contact details stay hidden. Talk through messages on the platform.")}</p>
            </article>
          );
        })}
      </div>
    </section>
  );
}