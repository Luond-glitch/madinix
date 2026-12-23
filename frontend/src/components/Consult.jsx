import { useEffect, useRef, useState } from "react";
import { addDoc, collection, doc, orderBy, query, runTransaction, serverTimestamp, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";
import { getDownloadURL, ref as sref, uploadBytes } from "firebase/storage";
import { db, storage } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import { SERVICES, friendly, fmtDate, newest, useDocLive, useQ } from "../lib/data.js";
import { sendNotification } from "../lib/notify.js";

const STATUS = {
  open: ["Waiting for an expert", "bg-white/20 text-goldhi"],
  direct: ["Request", "bg-gradient-to-b from-goldhi to-gold text-canopy"],
  accepted: ["Accepted", "bg-gradient-to-b from-goldhi to-gold text-canopy"],
  declined: ["Declined", "bg-red-200 text-red-900"],
  closed: ["Completed", "bg-white/20 text-white"],
};
const FILE_TYPES = { "application/pdf": 1, "image/png": 1, "image/jpeg": 1, "application/vnd.openxmlformats-officedocument.wordprocessingml.document": 1 };
const digitsOnly = (s) => String(s || "").replace(/\D/g, "");

function Msgs({ id, open, request }) {
  const { user } = useAuth(); const { t } = useI18n();
  const [text, setText] = useState(""); const [err, setErr] = useState(""); const end = useRef(null);
  const { data: msgs, error } = useQ(() => query(collection(db, "requests", id, "messages"), orderBy("createdAt")), [id]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs?.length]);

  const send = async (e) => {
    e.preventDefault(); const body = text.trim(); if (!body) return;
    try {
      await addDoc(collection(db, "requests", id, "messages"), { senderId: user.uid, body, createdAt: serverTimestamp() });
      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, t("New message on") + ` ${request.ref}`);
      }
      setText(""); setErr("");
    } catch (x) { setErr(friendly(x)); }
  };

  return (
    <div>
      <div className="gold-scroll max-h-64 space-y-2 overflow-y-auto" aria-live="polite">
        {msgs && !msgs.length && <p className="text-sm text-white/70">{t("No messages yet. Say hello.")}</p>}
        {(msgs || []).map((m) => (
          <div key={m.id} className={`flex ${m.senderId === user.uid ? "justify-end" : ""}`}>
            <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.senderId === user.uid ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/15"}`}>{m.body}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      {(err || error) && <p role="alert" className="mt-2 text-sm text-red-200">{err || error}</p>}
      {open && (
        <form onSubmit={send} className="mt-2 flex gap-2">
          <label htmlFor={`m${id}`} className="sr-only">{t("Message")}</label>
          <input id={`m${id}`} className="field" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Write a message")} />
          <button className="btn btn-gold" disabled={!text.trim()}>{t("Send")}</button>
        </form>
      )}
    </div>
  );
}

function Files({ id, open, request }) {
  const { user } = useAuth(); const { t } = useI18n();
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const { data } = useQ(() => collection(db, "requests", id, "files"), [id]);
  const files = [...(data || [])].sort(newest);

  const upload = async (e) => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    if (!FILE_TYPES[file.type]) return setErr(t("Allowed files: PDF, PNG, JPG and DOCX."));
    if (file.size > 5 * 1024 * 1024) return setErr(t("The file is larger than 5 MB."));
    setBusy(true); setErr("");
    try {
      const name = file.name.replace(/[^A-Za-z0-9._ -]/g, "_").slice(0, 100);
      const path = `requests/${id}/${Date.now()}-${name}`;
      await uploadBytes(sref(storage, path), file, { contentType: file.type });
      await addDoc(collection(db, "requests", id, "files"), { name, size: file.size, path, contentType: file.type, uploaderId: user.uid, createdAt: serverTimestamp() });
      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, t("New file on") + ` ${request.ref}: ${name}`);
      }
    } catch (x) { setErr(friendly(x)); } finally { setBusy(false); }
  };

  const download = async (f) => { try { window.open(await getDownloadURL(sref(storage, f.path)), "_blank", "noopener,noreferrer"); } catch (x) { setErr(friendly(x)); } };

  return (
    <div>
      {data && !files.length && <p className="text-sm text-white/70">{t("No files yet.")}</p>}
      <ul className="space-y-1 text-sm">
        {files.map((f) => (
          <li key={f.id}>
            <button onClick={() => download(f)} className="glow font-semibold text-goldhi underline">{f.name}</button>{" "}
            <span className="text-moss">· {f.uploaderId === user.uid ? t("you") : t("other person")} · {Math.max(1, Math.round(f.size / 1024))} KB</span>
          </li>
        ))}
      </ul>
      {open && (
        <div className="mt-3">
          <label htmlFor={`f${id}`} className="label">{t("Add a file (PDF, PNG, JPG or DOCX, up to 5 MB)")}</label>
          <input id={`f${id}`} type="file" accept=".pdf,.png,.jpg,.jpeg,.docx" disabled={busy} onChange={upload} className="text-sm" />
        </div>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-red-200">{err}</p>}
    </div>
  );
}

function Meetings({ id, open, request }) {
  const { user } = useAuth(); const { t } = useI18n();
  const [err, setErr] = useState(""); const [when, setWhen] = useState(""); const [note, setNote] = useState("");
  const { data } = useQ(() => collection(db, "requests", id, "appointments"), [id]);
  const list = [...(data || [])].sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));

  const propose = async (e) => {
    e.preventDefault();
    if (new Date(when) < new Date(Date.now() - 86400000)) return setErr(t("Choose a time in the future."));
    try {
      await addDoc(collection(db, "requests", id, "appointments"), { startsAt: when, note: note || null, proposedBy: user.uid, status: "proposed", createdAt: serverTimestamp() });
      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, t("A meeting time was proposed on") + ` ${request.ref}`);
      }
      setWhen(""); setNote(""); setErr("");
    } catch (x) { setErr(friendly(x)); }
  };

  const act = async (aid, status) => {
    try {
      await updateDoc(doc(db, "requests", id, "appointments", aid), { status });
      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, `${t("Meeting on")} ${request.ref} ${t("was")} ${t(status)}.`);
      }
    } catch (x) { setErr(friendly(x)); }
  };

  const S = { proposed: "Waiting for answer", confirmed: "Confirmed", declined: "Declined", cancelled: "Cancelled" };
  return (
    <div>
      {data && !list.length && <p className="text-sm text-white/70">{t("No meetings planned.")}</p>}
      <ul className="space-y-2 text-sm">
        {list.map((a) => {
          const mine = a.proposedBy === user.uid;
          return (
            <li key={a.id} className="rounded-lg bg-white/10 p-2">
              <b className="text-goldhi">{new Date(a.startsAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</b> ({t("East Africa Time")}) · {t(S[a.status])}{mine && a.status === "proposed" && ` (${t("you proposed")})`}
              {a.note && <p>{a.note}</p>}
              <div className="mt-1 flex gap-3">
                {a.status === "proposed" && !mine && (
                  <>
                    <button onClick={() => act(a.id, "confirmed")} className="glow font-semibold text-goldhi underline">{t("Accept")}</button>
                    <button onClick={() => act(a.id, "declined")} className="glow font-semibold underline">{t("Decline")}</button>
                  </>
                )}
                {open && ["proposed", "confirmed"].includes(a.status) && (
                  <button onClick={() => act(a.id, "cancelled")} className="glow font-semibold underline">{t("Cancel")}</button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {open && (
        <form onSubmit={propose} className="mt-3 space-y-2">
          <label htmlFor={`m${id}w`} className="label">{t("Propose a time (East Africa Time)")}</label>
          <input id={`m${id}w`} type="datetime-local" required className="field" value={when} onChange={(e) => setWhen(e.target.value)} />
          <input aria-label={t("Note")} className="field" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t("Where or how, for example a site visit or a phone call")} />
          <button className="btn btn-gold text-sm">{t("Propose")}</button>
        </form>
      )}
      {err && <p role="alert" className="mt-2 text-sm text-red-200">{err}</p>}
    </div>
  );
}

export function Thread({ id, open, request }) {
  const { t } = useI18n();
  const [tab, setTab] = useState("msg");
  return (
    <div className="mt-3 rounded-xl border border-gold/30 bg-black/20 p-3">
      <div role="tablist" className="mb-3 flex gap-2 text-sm">
        {[["msg", "Messages"], ["files", "Files"], ["meet", "Meetings"]].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-3 py-1 font-semibold transition ${tab === k ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}>{t(l)}</button>
        ))}
      </div>
      {tab === "msg" && <Msgs id={id} open={open} request={request} />}
      {tab === "files" && <Files id={id} open={open} request={request} />}
      {tab === "meet" && <Meetings id={id} open={open} request={request} />}
    </div>
  );
}

function RatingBox({ r }) {
  const { user } = useAuth(); const { t } = useI18n();
  const { data } = useDocLive(() => doc(db, "requests", r.id, "ratings", "rating"), [r.id]);
  const [stars, setStars] = useState(0); const [comment, setComment] = useState(""); const [err, setErr] = useState("");
  if (data === undefined) return null;
  if (data) return <span className="text-sm text-goldhi">{t("You rated")} {data.stars} / 5</span>;
  const send = async () => {
    try {
      await setDoc(doc(db, "requests", r.id, "ratings", "rating"), { stars, comment: comment || null, minerId: user.uid, expertId: r.expertId, createdAt: serverTimestamp() });
    } catch (x) { setErr(friendly(x)); }
  };
  return (
    <div className="w-full rounded-lg bg-white/10 p-3">
      <p className="text-sm font-semibold text-goldhi">{t("Rate this expert")}</p>
      <div role="radiogroup" aria-label={t("Stars")} className="mt-1 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} ${t(n > 1 ? "stars" : "star")}`} onClick={() => setStars(n)} className={`text-2xl transition ${n <= stars ? "text-goldhi" : "text-white/40"}`}>★</button>
        ))}
      </div>
      <input aria-label={t("Comment")} className="field mt-2" maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("Comment (optional)")} />
      {err && <p role="alert" className="mt-1 text-sm text-red-200">{err}</p>}
      <button onClick={send} disabled={!stars} className="btn btn-gold mt-2 text-sm">{t("Send rating")}</button>
    </div>
  );
}

function WhatsApp({ r }) {
  const { t } = useI18n();
  const digits = digitsOnly(r.waNumber);
  if (digits.length < 8) return null;
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(t("Hello, this is about request {ref} on the Responsible Gold Mining Platform.").replace("{ref}", r.ref))}`;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-gold">{t("Start WhatsApp chat")}</a>;
}

function WhatsAppClient({ r }) {
  const { t } = useI18n();
  const digits = digitsOnly(r.clientWhatsapp);
  if (digits.length < 8) return null;
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(t("Hello, this is about request {ref} on the Responsible Gold Mining Platform.").replace("{ref}", r.ref))}`;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-gold">{t("WhatsApp client")}</a>;
}

function MinerAlias({ id }) {
  const { data } = useDocLive(() => doc(db, "requests", id, "parties", "miner"), [id]);
  return data ? <>{data.alias}</> : <>…</>;
}

function RequestCard({ r, children, who, statusKey }) {
  const { t } = useI18n();
  const [chat, setChat] = useState(false);
  const st = STATUS[statusKey || r.status] || STATUS.open;
  return (
    <article className="panel pop">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-display text-lg font-semibold text-goldhi">{r.ref}: {r.service}</h3>
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${st[1]}`}>{t(st[0])}</span>
      </div>
      <p className="text-sm text-moss">{r.location} · {fmtDate(r.createdAt)}{r.targetExpertId && ` · ${t("sent to one expert")}`}</p>
      <p className="mt-2 whitespace-pre-wrap text-sm">{r.description}</p>
      {who && <p className="mt-2 text-sm"><b className="text-goldhi">{t(who.label)}: </b>{who.text}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {children}
        {["accepted", "closed"].includes(r.status) && (
          <button onClick={() => setChat(!chat)} className="btn bg-white/15 glow" aria-expanded={chat}>
            {chat ? t("Hide messages") : t("Messages")}
          </button>
        )}
      </div>
      {chat && <Thread id={r.id} open={r.status === "accepted"} request={r} />}
    </article>
  );
}

const closeRequest = (id) => updateDoc(doc(db, "requests", id), { status: "closed", closedAt: serverTimestamp() });

export function MinerRequests({ target, clearTarget }) {
  const { user } = useAuth(); const { t } = useI18n();
  const [f, setF] = useState({ service: "", location: "", description: "", whatsapp: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const { data, error } = useQ(() => query(collection(db, "requests"), where("minerId", "==", user.uid)), [user.uid]);
  const items = [...(data || [])].sort(newest);

  useEffect(() => {
    const existing = user?.whatsapp || user?.phone || "";
    if (existing) setF((prev) => (prev.whatsapp ? prev : { ...prev, whatsapp: existing }));
  }, [user]);

  useEffect(() => {
    if (!ok) return;
    const tm = setTimeout(() => setOk(""), 8000);
    return () => clearTimeout(tm);
  }, [ok]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(""); setOk("");
    try {
      const wa = digitsOnly(f.whatsapp);
      if (wa.length < 8) throw new Error(t("Enter a valid WhatsApp number with country code, for example +254 7XX XXX XXX."));

      const r = doc(collection(db, "requests")); const b = writeBatch(db);
      const refStr = `REQ-${r.id.slice(0, 5).toUpperCase()}`;
      b.set(r, {
        ref: refStr,
        minerId: user.uid,
        targetExpertId: target?.id ?? null,
        expertId: null,
        service: f.service,
        location: f.location.trim(),
        description: f.description.trim(),
        whatsapp: wa,
        status: "open",
        createdAt: serverTimestamp(),
      });
      const alias = (user.alias || user.username || user.fullName || (user.email ? String(user.email).split("@")[0] : "") || "client").trim().slice(0, 40);
      b.set(doc(r, "parties", "miner"), { alias: alias.length >= 3 ? alias : `user-${String(user.uid).slice(0, 6)}` });
      await b.commit();

      if (target?.id) await sendNotification(target.id, `${t("New consultation request")} ${refStr}: ${f.service}`);

      setF({ service: "", location: "", description: "", whatsapp: wa });
      setOk(`${t("Request")} ${refStr} ${t("sent successfully. An expert will be in touch soon.")}`);
      clearTarget();
    } catch (x) {
      setErr(t("Your request didn't send. Please try again later."));
    } finally { setBusy(false); }
  };

  return (
    <section className="pop space-y-6">
      <form onSubmit={submit} className="panel space-y-4">
        <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Request a consultation")}</h1>
        {target ? (
          <p className="rounded-lg bg-white/10 p-3">
            {t("Sending to")} <b className="text-goldhi">{target.name}</b>.{" "}
            <button type="button" onClick={clearTarget} className="glow underline">{t("Send to any verified expert instead")}</button>
          </p>
        ) : (
          <p className="text-sm text-moss">{t("Your request goes to all verified experts. The first to accept can message you. Your phone number is never shared.")}</p>
        )}

        {ok && <p role="status" className="rounded-lg bg-green-100 p-3 font-semibold text-green-900">✅ {ok}</p>}

        <div>
          <label htmlFor="svc" className="label">{t("What do you need?")}</label>
          <select id="svc" required className="field" value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })}>
            <option value="">{t("Choose a service")}</option>
            {SERVICES.map((s) => <option key={s} value={s}>{t(s)}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="loc" className="label">{t("General location (village or ward, no exact coordinates)")}</label>
          <input id="loc" required minLength={2} className="field" maxLength={160} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} />
        </div>
        <div>
          <label htmlFor="desc" className="label">{t("Describe the help you need")}</label>
          <textarea id="desc" required minLength={10} rows={4} maxLength={2000} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
        </div>
        <div>
          <label htmlFor="wa" className="label">{t("Your WhatsApp number (with country code)")}</label>
          <input id="wa" required type="tel" inputMode="tel" className="field" placeholder="+254 7XX XXX XXX" maxLength={20} value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <p className="mt-1 text-xs text-moss">{t("The expert who accepts your request can contact you on this WhatsApp number. It is only shared with them.")}</p>
        </div>

        <button className="btn btn-gold" disabled={busy}>{busy ? t("Sending…") : t("Send request")}</button>
      </form>

      {(err || error) && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>}

      <div>
        <h2 className="mb-3 font-display text-2xl font-semibold text-goldhi shadow-text">{t("My requests")}</h2>
        {data && !items.length && <p className="panel">{t("You have not sent any requests yet.")}</p>}
        <div className="space-y-4">
          {items.map((r) => (
            <RequestCard key={r.id} r={r} who={r.expertId && { label: "Expert", text: `${r.expertName || t("Expert")}${r.expertFirm ? `, ${r.expertFirm}` : ""}` }}>
              {r.status === "accepted" && <button onClick={() => closeRequest(r.id).catch((x) => setErr(friendly(x)))} className="btn bg-white/15 glow">{t("Mark complete")}</button>}
              {r.status === "accepted" && <WhatsApp r={r} />}
              {r.status === "closed" && r.expertId && <RatingBox r={r} />}
            </RequestCard>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ExpertOpen() {
  const { user } = useAuth(); const { t } = useI18n(); const [err, setErr] = useState("");
  // Show ONLY general/broadcast open requests (and requests returned to the pool after decline).
  const a = useQ(
    () => query(collection(db, "requests"), where("status", "==", "open"), where("targetExpertId", "==", null)),
    []
  );
  const items = [...(a.data || [])].sort(newest);

  const accept = async (r) => {
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "requests", r.id); const s = await tx.get(ref);
        const d = s.data();
        if (d.status !== "open") throw new Error(t("This request is no longer open."));

        const patch = {
          status: "accepted",
          expertId: user.uid,
          expertName: user.fullName,
          expertFirm: user.expert?.firm || "",
          acceptedAt: serverTimestamp(),
        };
        if (d.whatsapp) patch.clientWhatsapp = d.whatsapp;
        const expertWa = user.whatsapp || user.phone;
        if (user.expert?.whatsapp && expertWa) patch.waNumber = digitsOnly(expertWa);

        tx.update(ref, patch);
      });

      await sendNotification(r.minerId, `${user.fullName || t("An expert")} ${t("accepted your request")} ${r.ref}. ${t("You can now message them.")}`);
    } catch (x) { setErr(friendly(x)); }
  };

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Available clients")}</h1>
      <p className="mt-1 text-moss">{t("Client names and phone numbers stay hidden. After you accept, you can message the client by username.")}</p>
      {(err || a.error) && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{err || a.error}</p>}
      {a.data && !items.length && <p className="panel mt-4">{t("No open requests right now.")}</p>}
      <div className="mt-4 space-y-4">
        {items.map((r) => (
          <RequestCard key={r.id} r={r}>
            <button onClick={() => accept(r)} className="btn btn-gold">{t("Accept")}</button>
          </RequestCard>
        ))}
      </div>
    </section>
  );
}

export function ExpertMine() {
  const { user } = useAuth(); const { t } = useI18n(); const [err, setErr] = useState("");

  // 1) Accepted/closed requests where I am the assigned expert.
  const mine = useQ(
    () => query(collection(db, "requests"), where("expertId", "==", user.uid)),
    [user.uid]
  );

  // 2) Direct requests sent specifically to me that are still open (status "Request").
  const direct = useQ(
    () => query(collection(db, "requests"), where("status", "==", "open"), where("targetExpertId", "==", user.uid)),
    [user.uid]
  );

  const items = [...(mine.data || []), ...(direct.data || [])]
    .filter((v, i, arr) => arr.findIndex((x) => x.id === v.id) === i)
    .sort(newest);

  const accept = async (r) => {
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "requests", r.id);
        const s = await tx.get(ref);
        const d = s.data();
        if (d.status !== "open") throw new Error(t("This request is no longer open."));

        const patch = {
          status: "accepted",
          expertId: user.uid,
          expertName: user.fullName,
          expertFirm: user.expert?.firm || "",
          acceptedAt: serverTimestamp(),
        };
        if (d.whatsapp) patch.clientWhatsapp = d.whatsapp;
        const expertWa = user.whatsapp || user.phone;
        if (user.expert?.whatsapp && expertWa) patch.waNumber = digitsOnly(expertWa);

        tx.update(ref, patch);
      });

      await sendNotification(r.minerId, `${user.fullName || t("An expert")} ${t("accepted your request")} ${r.ref}. ${t("You can now message them.")}`);
    } catch (x) { setErr(friendly(x)); }
  };

  const declineDirect = async (r) => {
    try {
      // Return the request to the general pool so all verified experts see it in Available Clients.
      await updateDoc(doc(db, "requests", r.id), {
        targetExpertId: null,
        status: "open",
      });
      await sendNotification(
        r.minerId,
        `${t("Your request")} ${r.ref} ${t("was declined by the selected expert and is now open to other experts.")}`
      );
    } catch (x) { setErr(friendly(x)); }
  };

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("My consultations and messages")}</h1>
      {(err || mine.error || direct.error) && (
        <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">
          {err || mine.error || direct.error}
        </p>
      )}
      {mine.data && !items.length && <p className="panel mt-4">{t("No requests or consultations yet.")}</p>}
      <div className="mt-4 space-y-4">
        {items.map((r) => {
          const isDirectOpen = r.status === "open" && r.targetExpertId === user.uid;
          return (
            <RequestCard
              key={r.id}
              r={r}
              statusKey={isDirectOpen ? "direct" : undefined}
              who={{ label: "Client", text: <MinerAlias id={r.id} /> }}
            >
              {isDirectOpen && (
                <>
                  <button onClick={() => accept(r)} className="btn btn-gold">{t("Accept")}</button>
                  <button onClick={() => declineDirect(r)} className="btn bg-white/15 glow">{t("Decline")}</button>
                </>
              )}
              {r.status === "accepted" && (
                <button onClick={() => closeRequest(r.id).catch((x) => setErr(friendly(x)))} className="btn btn-gold">
                  {t("Mark complete")}
                </button>
              )}
              {r.status === "accepted" && <WhatsAppClient r={r} />}
            </RequestCard>
          );
        })}
      </div>
    </section>
  );
}

export function Notifications() {
  const { user } = useAuth(); const { t } = useI18n();
  const { data } = useQ(() => query(collection(db, "notifications"), where("userId", "==", user.uid)), [user.uid]);
  const items = [...(data || [])].sort(newest);
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!data || shown) return;
    setShown(new Set(data.filter((n) => !n.read).map((n) => n.id)));
    const unread = data.filter((n) => !n.read); if (!unread.length) return;
    const b = writeBatch(db); unread.forEach((n) => b.update(doc(db, "notifications", n.id), { read: true })); b.commit().catch(() => {});
  }, [data]); // eslint-disable-line

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("Notifications")}</h1>
      {data && !items.length && <p className="panel mt-4">{t("Nothing new.")}</p>}
      <ul className="mt-4 space-y-2">
        {items.map((n) => (
          <li key={n.id} className={`panel py-3 sm:py-3 ${shown?.has(n.id) ? "border-goldhi" : "opacity-70"}`}>
            {n.text}<span className="ml-2 text-xs text-white/60">{fmtDate(n.createdAt)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}