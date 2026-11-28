import { collection, doc, query, updateDoc, where } from "firebase/firestore";
import { useState } from "react";
import "../styles/whatsapp.css";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { SUPPORT } from "../lib/config.js";
import { fmtDate, friendly, newest, useQ } from "../lib/data.js";
import { SUPPORT_TOPICS, maskPhone, requestMessage, supportMessage, waLink, waNumberOk } from "../lib/whatsapp.js";

export const WaIcon = () => (<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z" /></svg>);

export function WhatsAppButton({ href, children }) {
  return href
    ? <a className="wa-btn" href={href} target="_blank" rel="noopener noreferrer"><WaIcon />{children}</a>
    : <span className="wa-btn" aria-disabled="true"><WaIcon />{children}</span>;
}

// Topic buttons that open WhatsApp to the platform's support number with the message already typed.
export function WhatsAppSupport() {
  const { user } = useAuth();
  if (!waNumberOk(SUPPORT.whatsapp)) return <p className="text-sm text-white/70">The platform's WhatsApp support number has not been added yet. The administrator sets it in <code>src/lib/config.js</code>.</p>;
  return (
    <div>
      <p className="mb-2 text-sm">Choose a topic. WhatsApp opens with the message ready to send.</p>
      <div className="wa-topics">{SUPPORT_TOPICS.map((t) => <WhatsAppButton key={t} href={waLink(SUPPORT.whatsapp, supportMessage(user, t))}>{t}</WhatsAppButton>)}</div>
    </div>
  );
}

const Safety = () => (
  <div className="panel">
    <h2 className="font-display text-xl font-semibold text-goldhi">Stay safe on WhatsApp</h2>
    <ul className="mt-2 ml-5 list-disc space-y-1 text-sm">
      <li>Never send your password or a one-time code, even to someone who says they work for the platform.</li>
      <li>WhatsApp chats happen outside this website. They are not moderated or recorded here.</li>
      <li>For an emergency such as a collapse or someone trapped, call 999 or 112. Do not wait for a WhatsApp reply.</li>
    </ul>
  </div>
);

function MemberSide() {
  const { user } = useAuth();
  const { data, error } = useQ(() => (user.role === "miner" ? query(collection(db, "requests"), where("minerId", "==", user.uid)) : null), [user.uid]);
  const reachable = [...(data || [])].filter((r) => r.status === "accepted" && r.waNumber).sort(newest);
  return (
    <section className="pop space-y-5">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">WhatsApp</h1>
      <div className="panel"><h2 className="mb-2 font-display text-xl font-semibold text-goldhi">Chat with platform support</h2><WhatsAppSupport /></div>
      {user.role === "miner" && (
        <div className="panel"><h2 className="mb-2 font-display text-xl font-semibold text-goldhi">Chat with your experts</h2>
          {error && <p role="alert" className="mb-2 rounded-lg bg-red-100 p-3 text-red-800">{error}</p>}
          {data && !reachable.length && <p className="wa-note">No experts yet. When an expert accepts your request and has turned WhatsApp on, they appear here. Your phone number is never shared with them.</p>}
          <ul className="space-y-3">{reachable.map((r) => (
            <li key={r.id} className="wa-row">
              <span><b className="text-goldhi">{r.expertName || "Expert"}</b><br /><span className="text-sm text-moss">{r.ref} · {r.service} · {fmtDate(r.createdAt)}</span></span>
              <WhatsAppButton href={waLink(r.waNumber, requestMessage(r.ref))}>Open WhatsApp</WhatsAppButton></li>))}</ul></div>)}
      <Safety />
    </section>
  );
}

function ExpertSide() {
  const { user } = useAuth(); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const on = !!user.expert?.whatsapp;
  const { data } = useQ(() => query(collection(db, "requests"), where("expertId", "==", user.uid)), [user.uid]);
  const shared = (data || []).filter((r) => r.waNumber).length;
  const toggle = async () => { setBusy(true); setErr(""); try { await updateDoc(doc(db, "experts", user.uid), { whatsapp: !on }); } catch (e) { setErr(friendly(e)); } finally { setBusy(false); } };
  return (
    <section className="pop space-y-5">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">WhatsApp</h1>
      <div className="panel space-y-3">
        <h2 className="font-display text-xl font-semibold text-goldhi">Let clients reach you on WhatsApp</h2>
        <p className="text-sm">When this is on, a miner whose request you <b>accept</b> sees a "Start WhatsApp chat" button that opens WhatsApp with your number: <b>{maskPhone(user.phone)}</b>. Nobody else sees your number, and it applies only to requests you accept after turning this on.</p>
        <div className="flex items-center gap-3">
          <button type="button" role="switch" aria-checked={on} aria-label="WhatsApp contact" className="wa-switch" onClick={toggle} disabled={busy} />
          <span className="font-semibold">{on ? "WhatsApp is ON" : "WhatsApp is OFF"}</span></div>
        {err && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>}
        <p className="wa-note">{shared} accepted request(s) currently let the client open WhatsApp.</p>
      </div>
      <div className="panel"><h2 className="mb-2 font-display text-xl font-semibold text-goldhi">Chat with platform support</h2><WhatsAppSupport /></div>
      <Safety />
    </section>
  );
}

export default function WhatsApp() {
  const { user } = useAuth();
  return user.role === "expert" ? <ExpertSide /> : <MemberSide />;
}
