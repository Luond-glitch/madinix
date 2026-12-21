import { useState } from "react";
import LIB from "../lib/library.js";
import { useI18n } from "../lib/i18n.jsx";

export default function Education() {
  const { t } = useI18n();
  const [q, setQ] = useState("");

  const mods = LIB.edu.filter((m) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    const raw = JSON.stringify(m).toLowerCase();
    const tr = [m.title, m.summary, m.caution, ...(m.points || [])]
      .map((v) => (v ? t(v) : ""))
      .join(" ")
      .toLowerCase();
    return raw.includes(needle) || tr.includes(needle);
  });

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Mining education")}</h1>
      <p className="mt-1 max-w-3xl">
        {t("General learning material on responsible mining of any mineral, from small-scale miners to larger operators. It is not a substitute for a site assessment. It gives principles, not sizes or designs: those must come from a qualified mining engineer or a licensed EIA expert.")}
      </p>
      <label htmlFor="edu-q" className="label mt-4">{t("Search")}</label>
      <input
        id="edu-q"
        className="field max-w-md"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t("Try water, dust, closure, royalties")}
      />
      {!mods.length && <p className="panel mt-4">{t("Nothing matches that search.")}</p>}
      <div className="mt-5 space-y-3">
        {mods.map((m, n) => (
          <details key={m.id} open={n === 0 && !q} className="panel pop group" style={{ animationDelay: `${Math.min(n, 8) * 50}ms` }}>
            <summary className="glow cursor-pointer font-display text-xl font-semibold">{t(m.title)}</summary>
            <p className="mt-2 text-moss">{t(m.summary)}</p>
            <ul className="mt-3 ml-5 list-disc space-y-1.5 text-sm">
              {(m.points || []).map((p) => <li key={p}>{t(p)}</li>)}
            </ul>
            {m.caution && (
              <p className="mt-3 rounded-lg bg-gold/20 p-3 text-sm">
                <b className="text-goldhi">{t("Remember")}: </b>{t(m.caution)}
              </p>
            )}
          </details>
        ))}
      </div>
    </section>
  );
}