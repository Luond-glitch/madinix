import { useState } from "react";
import { addDoc, collection, doc, query, serverTimestamp, setDoc, where, getDocs } from "firebase/firestore";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import { PHONE_IN_TEXT, STORY_CATS, fmtDate, friendly, newest, useDocLive, useQ } from "../lib/data.js";
import { sendNotification } from "../lib/notify.js";

const ST = {
  pending: ["Waiting for review", "bg-white/20 text-goldhi"],
  approved: ["Published", "bg-gradient-to-b from-goldhi to-gold text-canopy"],
  rejected: ["Not published", "bg-red-200 text-red-900"],
};
const displayName = (u) => u.username || u.fullName || "Member";

function Reader({ id, back }) {
  const { user } = useAuth(); const { t } = useI18n();
  const [c, setC] = useState(""); const [err, setErr] = useState(""); const [rep, setRep] = useState(""); const [msg, setMsg] = useState("");
  const story = useDocLive(() => doc(db, "stories", id), [id]);
  const cm = useQ(() => collection(db, "stories", id, "comments"), [id]);
  const s = story.data;

  const post = async (e) => {
    e.preventDefault();
    if (PHONE_IN_TEXT.test(c)) return setErr(t("Please remove phone numbers and other personal contact details."));
    try {
      await addDoc(collection(db, "stories", id, "comments"), { authorId: user.uid, authorName: displayName(user), body: c.trim(), createdAt: serverTimestamp() });
      if (s && s.authorId !== user.uid) {
        await sendNotification(s.authorId, `New comment on your story "${s.title.slice(0, 60)}"`);
      }
      setC(""); setErr("");
    } catch (x) { setErr(friendly(x)); }
  };

  const report = async () => {
    try {
      await setDoc(doc(db, "stories", id, "reports", user.uid), { reason: rep.trim(), createdAt: serverTimestamp() });
      setRep("");
      setMsg(t("Thank you. A moderator will review this story."));
    } catch (x) { setErr(friendly(x)); }
  };

  if (!s) return <p className="panel">{story.error || (s === null ? t("Story not found.") : t("Loading…"))}</p>;
  const thread = [...(cm.data || [])].sort((a, b) => -newest(a, b));

  return (
    <article className="panel pop">
      <button onClick={back} className="glow mb-3 text-sm font-semibold">{t("Back to stories")}</button>
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{s.title}</h1>
      <p className="text-sm text-moss">{t(s.category)} · {t("by")} {s.authorName} · {fmtDate(s.createdAt)}{s.location && ` · ${s.location}`}</p>
      <p className="mt-4 whitespace-pre-wrap">{s.body}</p>
      <h2 className="mt-6 font-display text-xl font-semibold text-goldhi">{t("Comments")} ({thread.length})</h2>
      <ul className="mt-2 space-y-2">{thread.map((x) => <li key={x.id} className="rounded-lg bg-white/10 p-3 text-sm"><b className="text-goldhi">{x.authorName}</b> · {fmtDate(x.createdAt)}<br />{x.body}</li>)}</ul>
      {s.status === "approved" && (
        <>
          <form onSubmit={post} className="mt-3 flex gap-2">
            <label htmlFor="cm" className="sr-only">{t("Comment")}</label>
            <input id="cm" className="field" maxLength={1000} value={c} onChange={(e) => setC(e.target.value)} placeholder={t("Add a comment or question")} />
            <button className="btn btn-gold" disabled={c.trim().length < 2}>{t("Post")}</button>
          </form>
          <details className="mt-4 text-sm">
            <summary className="glow cursor-pointer font-semibold">{t("Report this story")}</summary>
            <div className="mt-2 flex gap-2">
              <input aria-label={t("Reason")} className="field" maxLength={300} value={rep} onChange={(e) => setRep(e.target.value)} placeholder={t("Why should a moderator look at it?")} />
              <button onClick={report} disabled={rep.trim().length < 3} className="btn bg-white/15 glow">{t("Send")}</button>
            </div>
          </details>
        </>
      )}
      {msg && <p className="mt-3 rounded-lg bg-white/10 p-2 text-sm">{msg}</p>}
      {err && <p role="alert" className="mt-3 rounded-lg bg-red-100 p-2 text-sm text-red-800">{err}</p>}
    </article>
  );
}

export function StoryFeed() {
  const { t } = useI18n();
  const [open, setOpen] = useState(null);
  const { data, error } = useQ(() => query(collection(db, "stories"), where("status", "==", "approved")), []);
  const list = [...(data || [])].sort(newest);
  if (open) return <Reader id={open} back={() => setOpen(null)} />;
  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Community stories and mining experiences")}</h1>
      <p className="mt-1 text-moss">{t("Stories are reviewed by a moderator before they appear. They are personal experiences, not verified facts or advice.")}</p>
      {error && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{error}</p>}
      {data && !list.length && <p className="panel mt-4">{t("No stories have been published yet. Be the first to share one.")}</p>}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {list.map((s, n) => (
          <button key={s.id} onClick={() => setOpen(s.id)} style={{ animationDelay: `${n * 60}ms` }} className="panel pop text-left transition duration-300 hover:-translate-y-1 hover:border-goldhi">
            <h2 className="glow font-display text-xl font-semibold">{s.title}</h2>
            <p className="text-xs text-moss">{t(s.category)} · {s.authorName} · {fmtDate(s.createdAt)} · {s.commentCount || 0} {t("comments")}</p>
            <p className="mt-2 text-sm">{s.body.slice(0, 220)}{s.body.length > 220 ? "…" : ""}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

export function StoriesHub({ start = "read" }) {
  const { t } = useI18n();
  const [tab, setTab] = useState(start);
  return (
    <div>
      <div role="tablist" className="mb-4 flex gap-2">
        {[["read", "Read stories"], ["share", "Share your story"]].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-5 py-2 font-semibold transition ${tab === k ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}>{t(l)}</button>
        ))}
      </div>
      {tab === "read" ? <StoryFeed /> : <ShareStory />}
    </div>
  );
}

export function ShareStory() {
  const { user } = useAuth(); const { t } = useI18n();
  const [f, setF] = useState({ title: "", body: "", category: "", location: "", anonymous: false });
  const [err, setErr] = useState(""); const [ok, setOk] = useState(""); const [busy, setBusy] = useState(false);
  const mine = useQ(() => query(collection(db, "stories"), where("authorId", "==", user.uid)), [user.uid]);

  const submit = async (e) => {
    e.preventDefault(); setErr(""); setOk("");
    if ([f.title, f.body, f.location].some((x) => PHONE_IN_TEXT.test(x))) return setErr(t("Please remove phone numbers and other personal contact details."));
    setBusy(true);
    try {
      await addDoc(collection(db, "stories"), {
        authorId: user.uid, authorName: f.anonymous ? "Anonymous" : displayName(user), anonymous: f.anonymous,
        title: f.title.trim(), body: f.body.trim(), category: f.category, location: f.location.trim() || null,
        status: "pending", commentCount: 0, createdAt: serverTimestamp(),
      });
      const adminQ = query(collection(db, "users"), where("role", "==", "admin"));
      const adminSnap = await getDocs(adminQ);
      if (!adminSnap.empty) {
        await sendNotification(adminSnap.docs[0].id, `A new story is waiting for review: "${f.title.slice(0, 60)}"`);
      }
      setF({ title: "", body: "", category: "", location: "", anonymous: false });
      setOk(t("Thank you. Your story was sent to a moderator and will appear once approved."));
    } catch (x) { setErr(friendly(x)); } finally { setBusy(false); }
  };

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const list = [...(mine.data || [])].sort(newest);

  return (
    <section className="pop space-y-6">
      <form onSubmit={submit} className="panel space-y-4">
        <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Share your story")}</h1>
        <p className="rounded-lg bg-white/10 p-3 text-sm">{t("Do not include phone numbers, and do not accuse named people or organisations. Moderators check every story before it is published. Photo upload is coming later.")}</p>
        <div><label htmlFor="st" className="label">{t("Title")}</label><input id="st" required minLength={5} maxLength={120} className="field" value={f.title} onChange={set("title")} /></div>
        <div><label htmlFor="sc" className="label">{t("Category")}</label><select id="sc" required className="field" value={f.category} onChange={set("category")}><option value="">{t("Choose a category")}</option>{STORY_CATS.map((c) => <option key={c} value={c}>{t(c)}</option>)}</select></div>
        <div><label htmlFor="sb" className="label">{t("Your story (at least 30 characters)")}</label><textarea id="sb" required minLength={30} maxLength={5000} rows={7} className="field" value={f.body} onChange={set("body")} /></div>
        <div><label htmlFor="sl" className="label">{t("General location (optional)")}</label><input id="sl" maxLength={120} className="field" value={f.location} onChange={set("location")} /></div>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.anonymous} onChange={(e) => setF({ ...f, anonymous: e.target.checked })} /> {t("Publish anonymously")}</label>
        {err && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>}
        {ok && <p className="rounded-lg bg-white/15 p-3">{ok}</p>}
        <button className="btn btn-gold" disabled={busy}>{busy ? t("Sending…") : t("Submit for review")}</button>
      </form>
      <div>
        <h2 className="mb-3 font-display text-2xl font-semibold text-goldhi shadow-text">{t("My submissions")}</h2>
        {mine.data && !list.length && <p className="panel">{t("You have not submitted a story yet.")}</p>}
        <div className="space-y-3">
          {list.map((s) => (
            <div key={s.id} className="panel py-3 sm:py-3">
              <div className="flex flex-wrap justify-between gap-2">
                <b>{s.title}</b>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${ST[s.status][1]}`}>{t(ST[s.status][0])}</span>
              </div>
              {s.moderatorNote && <p className="mt-1 text-sm text-moss">{t("Moderator note")}: {s.moderatorNote}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}