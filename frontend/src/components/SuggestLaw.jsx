import { useEffect, useState } from "react";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import { BADGE, CATEGORIES, fmt, submitSuggestion, ui, watchMySuggestions } from "../lib/community.js";

const empty = { title: "", category: "law", description: "", reference: "", county: "", anonymous: false };

export default function SuggestLaw() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [form, setForm] = useState(empty);
  const [mine, setMine] = useState([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => watchMySuggestions(user.uid, setMine), [user.uid]);

  const set = (k) => (e) =>
    setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    if (form.title.trim().length < 5 || form.description.trim().length < 10)
      return setMsg({ ok: false, text: t("Add a title (5+ characters) and a description (10+ characters).") });
    setBusy(true); setMsg(null);
    try {
      await submitSuggestion(form, user);
      setForm(empty);
      setMsg({ ok: true, text: t("Thank you! Your suggestion was sent to our team for review.") });
    } catch (err) {
      console.error(err);
      setMsg({ ok: false, text: t("Could not send. Check your connection and try again.") });
    } finally { setBusy(false); }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={onSubmit} className="panel pop">
        <h1 className="font-display text-3xl font-extrabold text-goldhi">{t("Suggest a Law")}</h1>
        <p className="mt-2 max-w-2xl text-white/80">
          {t("Know a law, rule, guideline or resource that Madinix is missing? Tell us so that we review before adding it. Thank you")}
        </p>

        <label htmlFor="s-title" className={ui.label}>{t("Title")}</label>
        <input id="s-title" className="field w-full" value={form.title} onChange={set("title")} maxLength={120}
               placeholder={t("e.g. Rules on protective equipment for small-scale miners")} />

        <label htmlFor="s-cat" className={ui.label}>{t("Type")}</label>
        <select id="s-cat" className="field w-full" value={form.category} onChange={set("category")}>
          {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{t(c.label)}</option>)}
        </select>

        <label htmlFor="s-desc" className={ui.label}>{t("What should we add or change?")}</label>
        <textarea id="s-desc" className="field min-h-[120px] w-full" value={form.description} onChange={set("description")} maxLength={2000} />

        <label htmlFor="s-ref" className={ui.label}>{t("Where can we verify it? (name of the Act, section, or a link)")}</label>
        <input id="s-ref" className="field w-full" value={form.reference} onChange={set("reference")} maxLength={300} />

        <label htmlFor="s-county" className={ui.label}>{t("County or area it applies to (optional)")}</label>
        <input id="s-county" className="field w-full" value={form.county} onChange={set("county")} maxLength={80} />

        <label className="mt-4 flex items-center gap-2">
          <input type="checkbox" checked={form.anonymous} onChange={set("anonymous")} />
          {t("Hide my name")}
        </label>

        <button className={`${ui.btn} mt-5`} disabled={busy}>{busy ? t("Sending…") : t("Send suggestion")}</button>
        {msg && (
          <p role="status" className={`mt-3 rounded px-3 py-2 font-semibold ${msg.ok ? "bg-white/15 text-goldhi" : "bg-red-200 text-red-900"}`}>
            {msg.text}
          </p>
        )}
      </form>

      {mine.length > 0 && (
        <section className="panel">
          <h2 className="font-display text-2xl font-bold text-goldhi">{t("My suggestions")}</h2>
          <ul className="mt-3 divide-y divide-white/10">
            {mine.map((s) => (
              <li key={s.id} className="py-3">
                <strong>{s.title}</strong>{" "}
                <span className={`ml-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${BADGE[s.status]}`}>{t(s.status)}</span>
                <p className="text-sm text-white/60">{fmt(s.createdAt)}</p>
                {s.adminNote && <p className="mt-1 text-white/90">{t("Madinix team")}: {s.adminNote}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}