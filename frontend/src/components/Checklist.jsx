import { useEffect, useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import LIB from "../lib/library.js";
import { friendly, useDocLive } from "../lib/data.js";

const HELP = {
  safety: "Mining Safety",
  environment: "Environmental Protection",
  regs: "Environmental Regulations",
  experts: "EIA Experts",
  edu: "Mining Education",
  support: "Contact and Support",
  stories: "Community Stories",
};
const ITEMS = LIB.checklist.flatMap((g) => g.items);

export default function Checklist({ go }) {
  const { user } = useAuth();
  const { t } = useI18n();
  const saved = useDocLive(() => doc(db, "checklists", user.uid), [user.uid]);
  const [a, setA] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (saved.data !== undefined && !loaded) {
      setA(saved.data?.answers || {});
      setLoaded(true);
    }
  }, [saved.data]); // eslint-disable-line

  const pick = async (id, v) => {
    const next = { ...a, [id]: v };
    setA(next);
    setNote("");
    try {
      await setDoc(doc(db, "checklists", user.uid), {
        answers: next,
        updatedAt: serverTimestamp(),
      });
      setNote(t("Saved"));
    } catch (e) {
      setErr(friendly(e));
    }
  };

  const yes = ITEMS.filter((i) => a[i.id] === "yes").length;
  const pct = Math.round((100 * yes) / ITEMS.length);
  const todo = ITEMS.filter((i) => a[i.id] !== "yes");

  return (
    <section className="pop space-y-4">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">
        {t("Environmental self-assessment")}
      </h1>
      <p className="max-w-3xl">
        {t("Answer honestly. This is a good-practice check for you, not a legal compliance test or a certificate. Your answers are saved automatically and only you can see them.")}
      </p>
      {(err || saved.error) && (
        <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">
          {err || saved.error}
        </p>
      )}
      <div className="panel">
        <div className="flex items-center justify-between">
          <b className="text-goldhi">{yes} {t("of")} {ITEMS.length} {t("in place")}</b>
          <span className="text-sm text-moss">{note}</span>
        </div>
        <div
          className="mt-2 h-3 overflow-hidden rounded-full bg-white/15"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-gold to-goldhi transition-all duration-700"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {LIB.checklist.map((g) => (
        <fieldset key={g.group} className="panel">
          <legend className="px-2 font-display text-xl font-semibold text-goldhi">
            {t(g.group)}
          </legend>
          <ul className="space-y-4">
            {g.items.map((i) => (
              <li key={i.id}>
                <p>{t(i.text)}</p>
                <div role="radiogroup" aria-label={t(i.text)} className="mt-2 flex flex-wrap gap-2">
                  {[["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"]].map(([v, l]) => (
                    <button
                      key={v}
                      role="radio"
                      aria-checked={a[i.id] === v}
                      onClick={() => pick(i.id, v)}
                      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                        a[i.id] === v
                          ? "bg-gradient-to-b from-goldhi to-gold text-canopy"
                          : "bg-white/10 glow"
                      }`}
                    >
                      {t(l)}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </fieldset>
      ))}

      {todo.length > 0 && (
        <div className="panel">
          <h2 className="font-display text-xl font-semibold text-goldhi">
            {t("What to work on")} ({todo.length})
          </h2>
          <ul className="mt-2 space-y-1.5 text-sm">
            {todo.map((i) => (
              <li key={i.id}>
                {t(i.text)}{" "}
                <button
                  onClick={() => go(i.help)}
                  className="glow font-semibold text-goldhi underline"
                >
                  {t(HELP[i.help])}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}