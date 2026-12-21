import { useMemo, useState } from "react";
import LIB from "../lib/library.js";
import { useI18n } from "../lib/i18n.jsx";

const GOLD = "bg-gradient-to-b from-goldhi to-gold text-canopy", SOFT = "bg-white/20 text-goldhi", RED = "bg-red-200 text-red-900";
const BADGE = {
  official: ["Link checked", GOLD],
  secondary: ["Confirm on an official site", SOFT],
  unchecked: ["Not yet checked", RED],
  superseded: ["Replaced by newer rules", RED],
  repealed: ["Repealed. Do not rely on it", RED],
  draft: ["Draft, not law", SOFT],
  policy: ["Policy, not yet law", SOFT],
  court: ["Court decision", SOFT],
  operating: ["Operating, confirm status", GOLD],
  established: ["Established, confirm services", GOLD],
  closed: ["Closed or being restored", SOFT],
  planned: ["Planned or proposed", SOFT],
  unverified: ["Not verified", RED],
  tender: ["Tender stage, not a licence", SOFT],
};
const TITLE = {
  regulations: "Environmental regulations and mining compliance in Kenya",
  sites: "Official websites and authorities",
  infrastructure: "Mineral infrastructure and projects in Kenya",
};
const HINT = {
  regulations: "Try EIA, water, safety",
  sites: "Try NEMA, mining, Siaya",
  infrastructure: "Try gold, Kwale, soda ash",
};

function Open({ url }) {
  const { t } = useI18n();
  return url
    ? <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-gold mt-3 text-sm">{t("Open official source")}</a>
    : <p className="mt-3 text-sm text-white/60">{t("No link yet.")}</p>;
}

export default function Library({ kind }) {
  const { t } = useI18n();
  const [q, setQ] = useState("");

  const all = useMemo(() => {
    if (kind === "regulations") return LIB.regulations;
    if (kind === "sites") return LIB.sites;
    return [
      ...LIB.infrastructure.map((x) => ({ ...x, group: "Existing facilities and projects" })),
      ...(LIB.projects || []).map((x) => ({ ...x, group: "Mineral projects at tender stage" })),
    ];
  }, [kind]);

  const items = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return all;
    return all.filter((i) => {
      const raw = JSON.stringify(i).toLowerCase();
      const tr = [
        i.title, i.name, i.kind, i.regulator, i.mineral, i.location, i.type,
        i.stage, i.purpose, i.what, i.description, i.mining, i.access, i.note,
        i.source, i.group,
      ].map((v) => (v ? t(v) : "")).join(" ").toLowerCase();
      return raw.includes(needle) || tr.includes(needle);
    });
  }, [all, q, t]);

  const grouped = items.some((i) => i.group);
  const groups = grouped ? [...new Set(items.map((i) => i.group))] : [null];
  const when = new Date(LIB.checked).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t(TITLE[kind])}</h1>
      <p className="mt-1 max-w-3xl text-white">
        {t("Summaries are general guidance, not legal advice. Always read the official text. Links were checked on")} {when}; {t("each card shows how far.")}
      </p>
      {kind !== "sites" && (
        <p className="mt-2 max-w-3xl rounded-lg bg-white/10 p-3 text-sm">{t(LIB.scope_note)}</p>
      )}
      <label htmlFor="lib-q" className="label mt-4">{t("Search")}</label>
      <input id="lib-q" className="field max-w-md" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(HINT[kind])} />
      {!items.length && <p className="panel mt-4">{t("Nothing matches that search.")}</p>}
      {groups.map((g) => (
        <div key={g || "all"} className="mt-6">
          {g && <h2 className="mb-3 font-display text-xl font-semibold text-goldhi shadow-text">{t(g)}</h2>}
          <div className="grid gap-4 md:grid-cols-2">
            {items.filter((i) => !g || i.group === g).map((i, n) => {
              const b = BADGE[i.status] || [i.status, SOFT];
              return (
                <article key={i.id || i.name} className="panel pop transition duration-300 hover:-translate-y-1 hover:border-goldhi" style={{ animationDelay: `${Math.min(n, 8) * 50}ms` }}>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="glow font-display text-lg font-semibold">{t(i.title || i.name)}</h3>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${b[1]}`}>{t(b[0])}</span>
                  </div>
                  {i.kind && <p className="text-sm text-moss">{t(i.kind)} · {t("Regulator")}: {t(i.regulator)}</p>}
                  {i.mineral && <p className="text-sm text-moss">{t(i.mineral)} · {t(i.location)}</p>}
                  {i.type && <p className="text-sm text-moss">{t(i.type)}</p>}
                  {i.stage && <p className="mt-2 text-sm"><b className="text-goldhi">{t("Stage")}: </b>{t(i.stage)}</p>}
                  <p className="mt-2 text-sm">{t(i.purpose || i.what || i.description)}</p>
                  {i.mining && <p className="mt-2 text-sm"><b className="text-goldhi">{t("For miners")}: </b>{t(i.mining)}</p>}
                  {i.access && <p className="mt-2 text-sm"><b className="text-goldhi">{t("Access")}: </b>{t(i.access)}</p>}
                  {i.contact && <p className="mt-2 text-sm"><b className="text-goldhi">{t("Contact")}: </b>{t(i.contact)}</p>}
                  {i.note && <p className="mt-2 rounded-lg bg-white/10 p-2 text-xs">{t(i.note)}</p>}
                  {i.source && <p className="mt-2 text-xs text-white/60">{t("Source")}: {t(i.source)}</p>}
                  <Open url={i.link || i.url} />
                </article>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}