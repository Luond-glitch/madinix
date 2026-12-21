import { useState } from "react";
import LIB from "../lib/library.js";
import { useI18n } from "../lib/i18n.jsx";

const TITLE = {
  safety: "Mining safety and shaft collapse prevention",
  environment: "Environmental protection and rehabilitation",
};
const TAGS = [
  "All minerals",
  "Metals and coal",
  "Quarries and construction minerals",
  "Salts, fluorspar and gemstones",
  "Mineral sands, rare earths and radioactive minerals",
];

export default function Guides({ topic }) {
  const { t } = useI18n();
  const [tag, setTag] = useState("");
  const laws = Object.fromEntries(LIB.regulations.map((r) => [r.id, r]));
  const all = LIB.guides.filter((g) => g.topic === topic);
  const items = tag ? all.filter((g) => g.tag === tag) : all;
  const tags = TAGS.filter((x) => all.some((g) => g.tag === x));

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t(TITLE[topic])}</h1>
      <p className="mt-1 max-w-3xl">{t("General good-practice guidance, not legal requirements and not a site assessment. Each card links to the law it relates to, where there is one. For your own site, consult a licensed EIA expert.")}</p>

      {topic === "safety" && (
        <p role="alert" className="mt-4 rounded-xl border-2 border-red-300 bg-red-700/90 p-4 text-lg font-semibold text-white">
          {t(LIB.emergency)}
        </p>
      )}

      {tags.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={t("Filter by mineral type")}>
          {["", ...tags].map((x) => (
            <button
              key={x || "all"}
              onClick={() => setTag(x)}
              aria-pressed={tag === x}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${tag === x ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}
            >
              {x ? t(x) : t("Everything")}
            </button>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {items.map((g, n) => {
          const law = g.law && laws[g.law];
          return (
            <article key={g.id} className="panel pop transition duration-300 hover:-translate-y-1 hover:border-goldhi" style={{ animationDelay: `${Math.min(n, 8) * 50}ms` }}>
              {g.tag && <p className="text-xs font-bold text-goldhi">{t(g.tag)}</p>}
              <h2 className="glow font-display text-lg font-semibold">{t(g.title)}</h2>
              <p className="mt-1 text-sm text-moss">{t(g.intro)}</p>

              <h3 className="mt-3 text-sm font-bold text-goldhi">{t("Do")}</h3>
              <ul className="ml-5 list-disc text-sm">
                {g.do.map((x) => <li key={x}>{t(x)}</li>)}
              </ul>

              <h3 className="mt-3 text-sm font-bold text-goldhi">{t("Do not")}</h3>
              <ul className="ml-5 list-disc text-sm">
                {g.dont.map((x) => <li key={x}>{t(x)}</li>)}
              </ul>

              {g.help && <p className="mt-3 text-sm"><b className="text-goldhi">{t("Get help")}: </b>{t(g.help)}</p>}

              {law && (
                <a href={law.link} target="_blank" rel="noopener noreferrer" className="glow mt-2 inline-block text-sm font-semibold text-goldhi underline">
                  {t("Related law")}: {t(law.title)}
                </a>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}