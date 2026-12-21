import LIB from "../lib/library.js";
import { SUPPORT } from "../lib/config.js";
import { useI18n } from "../lib/i18n.jsx";
import { WhatsAppSupport } from "./WhatsApp.jsx";

const BADGE = {
  official: ["From an official document", "bg-gradient-to-b from-goldhi to-gold text-canopy"],
  multi: ["Published by several sources", "bg-white/20 text-goldhi"],
  single: ["One source: confirm", "bg-white/20 text-white"],
  unchecked: ["Not yet verified", "bg-red-200 text-red-900"],
};
const tel = (p) => `tel:${p.replace(/[^\d+]/g, "")}`;

export default function Support() {
  const { t } = useI18n();
  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Contact and support")}</h1>
      <p role="alert" className="mt-3 rounded-xl border-2 border-red-300 bg-red-700/90 p-4 text-lg font-semibold text-white">
        {t("Someone hurt, trapped or in danger? Call 999 or 112 now. Do not wait to use the website.")}
      </p>
      <p className="mt-2 text-sm text-moss">
        {t("Tap a number to call on a phone. Numbers are shown with how well they were confirmed, so check anything marked as one source.")}
      </p>
      {LIB.support.map((g) => (
        <div key={g.group} className="mt-6">
          <h2 className="mb-3 font-display text-xl font-semibold text-goldhi shadow-text">{t(g.group)}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {g.items.map((i) => {
              const b = BADGE[i.status] || [i.status, "bg-white/20 text-white"];
              return (
                <article key={i.name} className="panel pop transition duration-300 hover:-translate-y-1 hover:border-goldhi">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="glow font-display text-lg font-semibold">{t(i.name)}</h3>
                    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${b[1]}`}>{t(b[0])}</span>
                  </div>
                  <p className="mt-1 text-sm"><b className="text-goldhi">{t("When to call")}: </b>{t(i.when)}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {i.phones.map((p) => <a key={p} href={tel(p)} className="btn btn-gold text-sm">{t("Call")} {p}</a>)}
                    {i.email && <a href={`mailto:${i.email}`} className="btn bg-white/15 text-sm glow">{i.email}</a>}
                  </div>
                  {i.extra && <p className="mt-2 text-sm">{t("Also")}: {i.extra.join(" · ")}</p>}
                  {i.note && <p className="mt-2 rounded-lg bg-white/10 p-2 text-xs">{t(i.note)}</p>}
                </article>
              );
            })}
          </div>
        </div>
      ))}
      <div className="mt-6">
        <h2 className="mb-3 font-display text-xl font-semibold text-goldhi shadow-text">{t("This platform")}</h2>
        <article className="panel">
          <p>
            {t("Ask the")} <b className="text-goldhi">{t("AI Mining Assistant")}</b> {t("a question, or open")} <b className="text-goldhi">{t("EIA Experts")}</b> {t("and send a consultation request. Experts reply through messages on the platform.")}
          </p>
          {(SUPPORT.email || SUPPORT.phone) && (
            <p className="mt-2">
              {t("Platform support")}: {SUPPORT.email && <a className="glow underline" href={`mailto:${SUPPORT.email}`}>{SUPPORT.email}</a>}{" "}
              {SUPPORT.phone && <a className="glow underline" href={tel(SUPPORT.phone)}>{SUPPORT.phone}</a>}
            </p>
          )}
          <div className="mt-3"><WhatsAppSupport /></div>
        </article>
      </div>
    </section>
  );
}