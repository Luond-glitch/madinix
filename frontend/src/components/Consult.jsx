import { useEffect, useRef, useState } from "react";
import { addDoc, collection, doc, orderBy, query, runTransaction, serverTimestamp, setDoc, updateDoc, where, writeBatch } from "firebase/firestore";
import { getDownloadURL, ref as sref, uploadBytes } from "firebase/storage";
import { db, storage } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { SERVICES, friendly, fmtDate, newest, toDate, useDocLive, useQ } from "../lib/data.js";
import { sendNotification } from "../lib/notify.js";

const STATUS = { open: ["Waiting for an expert", "bg-white/20 text-goldhi"], accepted: ["Accepted", "bg-gradient-to-b from-goldhi to-gold text-canopy"],
                 declined: ["Declined", "bg-red-200 text-red-900"], closed: ["Completed", "bg-white/20 text-white"] };
const FILE_TYPES = { "application/pdf": 1, "image/png": 1, "image/jpeg": 1, "application/vnd.openxmlformats-officedocument.wordprocessingml.document": 1 };

// Normalize a phone/WhatsApp input to digits only
const digitsOnly = (s) => String(s || "").replace(/\D/g, "");

// ✅ MSGS NOW RECEIVES THE REQUEST OBJECT
function Msgs({ id, open, request }) {
  const { user } = useAuth(); const [text, setText] = useState(""); const [err, setErr] = useState(""); const end = useRef(null);
  const { data: msgs, error } = useQ(() => query(collection(db, "requests", id, "messages"), orderBy("createdAt")), [id]);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs?.length]);

  const send = async (e) => {
    e.preventDefault(); const body = text.trim(); if (!body) return;
    try {
      await addDoc(collection(db, "requests", id, "messages"), { senderId: user.uid, body, createdAt: serverTimestamp() });

      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, `New message on ${request.ref}`);
      }

      setText(""); setErr("");
    } catch (x) { setErr(friendly(x)); }
  };

  return (
    <div>
      <div className="gold-scroll max-h-64 space-y-2 overflow-y-auto" aria-live="polite">
        {msgs && !msgs.length && <p className="text-sm text-white/70">No messages yet. Say hello.</p>}
        {(msgs || []).map((m) => (<div key={m.id} className={`flex ${m.senderId === user.uid ? "justify-end" : ""}`}>
          <p className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.senderId === user.uid ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/15"}`}>{m.body}</p></div>))}
        <div ref={end} />
      </div>
      {(err || error) && <p role="alert" className="mt-2 text-sm text-red-200">{err || error}</p>}
      {open && <form onSubmit={send} className="mt-2 flex gap-2"><label htmlFor={`m${id}`} className="sr-only">Message</label>
        <input id={`m${id}`} className="field" maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" /><button className="btn btn-gold" disabled={!text.trim()}>Send</button></form>}
    </div>
  );
}

// ✅ FILES NOW RECEIVES THE REQUEST OBJECT
function Files({ id, open, request }) {
  const { user } = useAuth(); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const { data } = useQ(() => collection(db, "requests", id, "files"), [id]);
  const files = [...(data || [])].sort(newest);

  const upload = async (e) => {
    const file = e.target.files[0]; e.target.value = ""; if (!file) return;
    if (!FILE_TYPES[file.type]) return setErr("Allowed files: PDF, PNG, JPG and DOCX.");
    if (file.size > 5 * 1024 * 1024) return setErr("The file is larger than 5 MB.");
    setBusy(true); setErr("");
    try {
      const name = file.name.replace(/[^A-Za-z0-9._ -]/g, "_").slice(0, 100); const path = `requests/${id}/${Date.now()}-${name}`;
      await uploadBytes(sref(storage, path), file, { contentType: file.type });
      await addDoc(collection(db, "requests", id, "files"), { name, size: file.size, path, contentType: file.type, uploaderId: user.uid, createdAt: serverTimestamp() });

      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, `New file on ${request.ref}: ${name}`);
      }

    } catch (x) { setErr(friendly(x)); } finally { setBusy(false); }
  };

  const download = async (f) => { try { window.open(await getDownloadURL(sref(storage, f.path)), "_blank", "noopener,noreferrer"); } catch (x) { setErr(friendly(x)); } };

  return (
    <div>{data && !files.length && <p className="text-sm text-white/70">No files yet.</p>}
      <ul className="space-y-1 text-sm">{files.map((f) => <li key={f.id}><button onClick={() => download(f)} className="glow font-semibold text-goldhi underline">{f.name}</button> <span className="text-moss">· {f.uploaderId === user.uid ? "you" : "other person"} · {Math.max(1, Math.round(f.size / 1024))} KB</span></li>)}</ul>
      {open && <div className="mt-3"><label htmlFor={`f${id}`} className="label">Add a file (PDF, PNG, JPG or DOCX, up to 5 MB)</label>
        <input id={`f${id}`} type="file" accept=".pdf,.png,.jpg,.jpeg,.docx" disabled={busy} onChange={upload} className="text-sm" /></div>}
      {err && <p role="alert" className="mt-2 text-sm text-red-200">{err}</p>}</div>
  );
}

// ✅ MEETINGS NOW RECEIVES THE REQUEST OBJECT
function Meetings({ id, open, request }) {
  const { user } = useAuth(); const [err, setErr] = useState(""); const [when, setWhen] = useState(""); const [note, setNote] = useState("");
  const { data } = useQ(() => collection(db, "requests", id, "appointments"), [id]);
  const list = [...(data || [])].sort((a, b) => String(a.startsAt).localeCompare(String(b.startsAt)));

  const propose = async (e) => {
    e.preventDefault(); if (new Date(when) < new Date(Date.now() - 86400000)) return setErr("Choose a time in the future.");
    try {
      await addDoc(collection(db, "requests", id, "appointments"), { startsAt: when, note: note || null, proposedBy: user.uid, status: "proposed", createdAt: serverTimestamp() });

      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, `A meeting time was proposed on ${request.ref}`);
      }

      setWhen(""); setNote(""); setErr(""); }
    catch (x) { setErr(friendly(x)); }
  };

  const act = async (aid, status) => {
    try {
      await updateDoc(doc(db, "requests", id, "appointments", aid), { status });

      if (request) {
        const otherId = request.minerId === user.uid ? request.expertId : request.minerId;
        if (otherId) await sendNotification(otherId, `Meeting on ${request.ref} was ${status}.`);
      }
    } catch (x) { setErr(friendly(x)); }
  };

  const S = { proposed: "Waiting for answer", confirmed: "Confirmed", declined: "Declined", cancelled: "Cancelled" };
  return (
    <div>{data && !list.length && <p className="text-sm text-white/70">No meetings planned.</p>}
      <ul className="space-y-2 text-sm">{list.map((a) => { const mine = a.proposedBy === user.uid; return (
        <li key={a.id} className="rounded-lg bg-white/10 p-2"><b className="text-goldhi">{new Date(a.startsAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</b> (East Africa Time) · {S[a.status]}{mine && a.status === "proposed" && " (you proposed)"}
          {a.note && <p>{a.note}</p>}
          <div className="mt-1 flex gap-3">{a.status === "proposed" && !mine && <><button onClick={() => act(a.id, "confirmed")} className="glow font-semibold text-goldhi underline">Accept</button><button onClick={() => act(a.id, "declined")} className="glow font-semibold underline">Decline</button></>}
            {open && ["proposed", "confirmed"].includes(a.status) && <button onClick={() => act(a.id, "cancelled")} className="glow font-semibold underline">Cancel</button>}</div></li>); })}</ul>
      {open && <form onSubmit={propose} className="mt-3 space-y-2"><label htmlFor={`m${id}w`} className="label">Propose a time (East Africa Time)</label>
        <input id={`m${id}w`} type="datetime-local" required className="field" value={when} onChange={(e) => setWhen(e.target.value)} />
        <input aria-label="Note" className="field" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Where or how, for example a site visit or a phone call" />
        <button className="btn btn-gold text-sm">Propose</button></form>}
      {err && <p role="alert" className="mt-2 text-sm text-red-200">{err}</p>}</div>
  );
}

// ✅ FIXED: Added `export` so WhatsApp.jsx can import Thread
export function Thread({ id, open, request }) {
  const [tab, setTab] = useState("msg");
  return (
    <div className="mt-3 rounded-xl border border-gold/30 bg-black/20 p-3">
      <div role="tablist" className="mb-3 flex gap-2 text-sm">{[["msg", "Messages"], ["files", "Files"], ["meet", "Meetings"]].map(([k, l]) => (
        <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-3 py-1 font-semibold transition ${tab === k ? "bg-gradient-to-b from-goldhi to-gold text-canopy" : "bg-white/10 glow"}`}>{l}</button>))}</div>
      {tab === "msg" && <Msgs id={id} open={open} request={request} />}{tab === "files" && <Files id={id} open={open} request={request} />}{tab === "meet" && <Meetings id={id} open={open} request={request} />}
    </div>
  );
}

function RatingBox({ r }) {
  const { user } = useAuth(); const { data } = useDocLive(() => doc(db, "requests", r.id, "ratings", "rating"), [r.id]);
  const [stars, setStars] = useState(0); const [comment, setComment] = useState(""); const [err, setErr] = useState("");
  if (data === undefined) return null;
  if (data) return <span className="text-sm text-goldhi">You rated {data.stars} / 5</span>;
  const send = async () => { try { await setDoc(doc(db, "requests", r.id, "ratings", "rating"), { stars, comment: comment || null, minerId: user.uid, expertId: r.expertId, createdAt: serverTimestamp() }); } catch (x) { setErr(friendly(x)); } };
  return (
    <div className="w-full rounded-lg bg-white/10 p-3"><p className="text-sm font-semibold text-goldhi">Rate this expert</p>
      <div role="radiogroup" aria-label="Stars" className="mt-1 flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} role="radio" aria-checked={stars === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setStars(n)} className={`text-2xl transition ${n <= stars ? "text-goldhi" : "text-white/40"}`}>★</button>)}</div>
      <input aria-label="Comment" className="field mt-2" maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Comment (optional)" />
      {err && <p role="alert" className="mt-1 text-sm text-red-200">{err}</p>}<button onClick={send} disabled={!stars} className="btn btn-gold mt-2 text-sm">Send rating</button></div>
  );
}

// WhatsApp button — guarded so it only renders when there's a valid number
function WhatsApp({ r }) {
  const digits = digitsOnly(r.waNumber);
  if (digits.length < 8) return null;
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(`Hello, this is about request ${r.ref} on the Responsible Gold Mining Platform.`)}`;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-gold">Start WhatsApp chat</a>;
}

// Expert-side WhatsApp to the client (uses clientWhatsapp stored on accept)
function WhatsAppClient({ r }) {
  const digits = digitsOnly(r.clientWhatsapp);
  if (digits.length < 8) return null;
  const url = `https://wa.me/${digits}?text=${encodeURIComponent(`Hello, this is about request ${r.ref} on the Responsible Gold Mining Platform.`)}`;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="btn btn-gold">WhatsApp client</a>;
}

function MinerAlias({ id }) {
  const { data } = useDocLive(() => doc(db, "requests", id, "parties", "miner"), [id]);
  return data ? <>{data.alias}</> : <>…</>;
}

// ✅ REQUEST CARD NOW PASSES THE REQUEST TO THREAD
function RequestCard({ r, children, who }) {
  const [chat, setChat] = useState(false); const st = STATUS[r.status];
  return (
    <article className="panel pop">
      <div className="flex flex-wrap items-start justify-between gap-2"><h3 className="font-display text-lg font-semibold text-goldhi">{r.ref}: {r.service}</h3><span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${st[1]}`}>{st[0]}</span></div>
      <p className="text-sm text-moss">{r.location} · {fmtDate(r.createdAt)}{r.targetExpertId && " · sent to one expert"}</p>
      <p className="mt-2 whitespace-pre-wrap text-sm">{r.description}</p>
      {who && <p className="mt-2 text-sm"><b className="text-goldhi">{who.label}: </b>{who.text}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {children}
        {["accepted", "closed"].includes(r.status) && <button onClick={() => setChat(!chat)} className="btn bg-white/15 glow" aria-expanded={chat}>{chat ? "Hide messages" : "Messages"}</button>}
      </div>
      {chat && <Thread id={r.id} open={r.status === "accepted"} request={r} />}
    </article>
  );
}

const closeRequest = (id) => updateDoc(doc(db, "requests", id), { status: "closed", closedAt: serverTimestamp() });

// ✅ MINER / RESEARCHER / INVESTOR REQUESTS
export function MinerRequests({ target, clearTarget }) {
  const { user } = useAuth();
  const [f, setF] = useState({ service: "", location: "", description: "", whatsapp: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");              // ✅ success message state
  const { data, error } = useQ(() => query(collection(db, "requests"), where("minerId", "==", user.uid)), [user.uid]);
  const items = [...(data || [])].sort(newest);

  // Prefill WhatsApp from the profile if available (helps miners; Google users must type it)
  useEffect(() => {
    const existing = user?.whatsapp || user?.phone || "";
    if (existing) setF((prev) => (prev.whatsapp ? prev : { ...prev, whatsapp: existing }));
  }, [user]); // eslint-disable-line

  // Auto-hide the success banner after a while
  useEffect(() => {
    if (!ok) return;
    const t = setTimeout(() => setOk(""), 8000);
    return () => clearTimeout(t);
  }, [ok]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr(""); setOk("");        // ✅ clear previous messages
    try {
      const wa = digitsOnly(f.whatsapp);
      if (wa.length < 8) throw new Error("Enter a valid WhatsApp number with country code, for example +254 7XX XXX XXX.");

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
      // ✅ safe alias: never undefined (falls back to fullName / email / uid)
      const alias = (user.alias || user.username || user.fullName || (user.email ? String(user.email).split("@")[0] : "") || "client").trim().slice(0, 40);
      b.set(doc(r, "parties", "miner"), { alias: alias.length >= 3 ? alias : `user-${String(user.uid).slice(0, 6)}` });
      await b.commit();

      if (target?.id) {
        await sendNotification(target.id, `New consultation request ${refStr}: ${f.service}`);
      }

      setF({ service: "", location: "", description: "", whatsapp: wa });
      // ✅ success: show confirmation with the request reference
      setOk(`Request ${refStr} sent successfully. An expert will be in touch soon.`);
      clearTarget();
    } catch (x) {
      // ✅ failure: clear, human-friendly message
      setErr("Your request didn't send. Please try again later.");
    } finally { setBusy(false); }
  };

  return (
    <section className="pop space-y-6">
      <form onSubmit={submit} className="panel space-y-4">
        <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">Request a consultation</h1>
        {target ? <p className="rounded-lg bg-white/10 p-3">Sending to <b className="text-goldhi">{target.name}</b>. <button type="button" onClick={clearTarget} className="glow underline">Send to any verified expert instead</button></p>
                : <p className="text-sm text-moss">Your request goes to all verified experts. The first to accept can message you. Your phone number is never shared.</p>}

        {/* ✅ success banner */}
        {ok && (
          <p role="status" className="rounded-lg bg-green-100 p-3 font-semibold text-green-900">✅ {ok}</p>
        )}

        <div><label htmlFor="svc" className="label">What do you need?</label>
          <select id="svc" required className="field" value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })}><option value="">Choose a service</option>{SERVICES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="loc" className="label">General location (village or ward, no exact coordinates)</label>
          <input id="loc" required minLength={2} className="field" maxLength={160} value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></div>
        <div><label htmlFor="desc" className="label">Describe the help you need</label>
          <textarea id="desc" required minLength={10} rows={4} maxLength={2000} className="field" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>

        {/* ✅ WhatsApp number field — lets Google-signed-in users connect */}
        <div>
          <label htmlFor="wa" className="label">Your WhatsApp number (with country code)</label>
          <input
            id="wa"
            required
            type="tel"
            inputMode="tel"
            className="field"
            placeholder="+254 7XX XXX XXX"
            maxLength={20}
            value={f.whatsapp}
            onChange={(e) => setF({ ...f, whatsapp: e.target.value })}
          />
          <p className="mt-1 text-xs text-moss">The expert who accepts your request can contact you on this WhatsApp number. It is only shared with them.</p>
        </div>

        <button className="btn btn-gold" disabled={busy}>{busy ? "Sending…" : "Send request"}</button>
      </form>

      {/* ✅ failure / query error banner (below the form) */}
      {(err || error) && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>}

      <div><h2 className="mb-3 font-display text-2xl font-semibold text-goldhi shadow-text">My requests</h2>
        {data && !items.length && <p className="panel">You have not sent any requests yet.</p>}
        <div className="space-y-4">{items.map((r) => (
          <RequestCard key={r.id} r={r} who={r.expertId && { label: "Expert", text: `${r.expertName || "Expert"}${r.expertFirm ? `, ${r.expertFirm}` : ""}` }}>
            {r.status === "accepted" && <button onClick={() => closeRequest(r.id).catch((x) => setErr(friendly(x)))} className="btn bg-white/15 glow">Mark complete</button>}
            {r.status === "accepted" && <WhatsApp r={r} />}
            {r.status === "closed" && r.expertId && <RatingBox r={r} />}
          </RequestCard>))}</div></div>
    </section>
  );
}

// ✅ EXPERT OPEN NOTIFIES MINER WHEN ACCEPTED
export function ExpertOpen() {
  const { user } = useAuth(); const [err, setErr] = useState("");
  const a = useQ(() => query(collection(db, "requests"), where("status", "==", "open"), where("targetExpertId", "==", null)), []);
  const b = useQ(() => query(collection(db, "requests"), where("status", "==", "open"), where("targetExpertId", "==", user.uid)), [user.uid]);
  const items = [...(a.data || []), ...(b.data || [])].sort(newest);

  const accept = async (r) => {
    try {
      await runTransaction(db, async (tx) => {
        const ref = doc(db, "requests", r.id); const s = await tx.get(ref);
        const d = s.data();
        if (d.status !== "open") throw new Error("This request is no longer open.");

        const patch = {
          status: "accepted",
          expertId: user.uid,
          expertName: user.fullName,
          expertFirm: user.expert?.firm || "",
          acceptedAt: serverTimestamp(),
        };
        // ✅ requester's WhatsApp (from the form) — expert uses this to contact the client
        if (d.whatsapp) patch.clientWhatsapp = d.whatsapp;
        // ✅ expert's WhatsApp (if enabled) — miner uses this to contact the expert
        const expertWa = user.whatsapp || user.phone;
        if (user.expert?.whatsapp && expertWa) patch.waNumber = digitsOnly(expertWa);

        tx.update(ref, patch);
      });

      await sendNotification(r.minerId, `${user.fullName || "An expert"} accepted your request ${r.ref}. You can now message them.`);

    } catch (x) { setErr(friendly(x)); }
  };

  const decline = (r) => {
    updateDoc(doc(db, "requests", r.id), { status: "declined" })
      .then(() => sendNotification(r.minerId, `Your request ${r.ref} was declined. You can send it to another expert.`))
      .catch((x) => setErr(friendly(x)));
  };

  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">Available clients</h1>
      <p className="mt-1 text-moss">Client names and phone numbers stay hidden. After you accept, you can message the client by username.</p>
      {(err || a.error || b.error) && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{err || a.error || b.error}</p>}
      {a.data && !items.length && <p className="panel mt-4">No open requests right now.</p>}
      <div className="mt-4 space-y-4">{items.map((r) => (
        <RequestCard key={r.id} r={r}>
          <button onClick={() => accept(r)} className="btn btn-gold">Accept</button>
          {r.targetExpertId === user.uid && <button onClick={() => decline(r)} className="btn bg-white/15 glow">Decline</button>}
        </RequestCard>))}</div>
    </section>
  );
}

export function ExpertMine() {
  const { user } = useAuth(); const [err, setErr] = useState("");
  const { data, error } = useQ(() => query(collection(db, "requests"), where("expertId", "==", user.uid)), [user.uid]);
  const items = [...(data || [])].sort(newest);
  return (
    <section className="pop">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">My consultations and messages</h1>
      {(err || error) && <p role="alert" className="mt-4 rounded-lg bg-red-100 p-3 text-red-800">{err || error}</p>}
      {data && !items.length && <p className="panel mt-4">Accept a request under Available Clients to start a conversation.</p>}
      <div className="mt-4 space-y-4">{items.map((r) => (
        <RequestCard key={r.id} r={r} who={{ label: "Client", text: <MinerAlias id={r.id} /> }}>
          {r.status === "accepted" && <button onClick={() => closeRequest(r.id).catch((x) => setErr(friendly(x)))} className="btn btn-gold">Mark complete</button>}
          {r.status === "accepted" && <WhatsAppClient r={r} />}
        </RequestCard>))}</div>
    </section>
  );
}

// ✅ NOTIFICATIONS COMPONENT
export function Notifications() {
  const { user } = useAuth();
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
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">Notifications</h1>
      {data && !items.length && <p className="panel mt-4">Nothing new.</p>}
      <ul className="mt-4 space-y-2">{items.map((n) => (
        <li key={n.id} className={`panel py-3 sm:py-3 ${shown?.has(n.id) ? "border-goldhi" : "opacity-70"}`}>{n.text}<span className="ml-2 text-xs text-white/60">{fmtDate(n.createdAt)}</span></li>))}</ul>
    </section>
  );
}