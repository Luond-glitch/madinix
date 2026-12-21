import { collection, doc, query, updateDoc, where } from "firebase/firestore";
import { useState } from "react";
import "../styles/whatsapp.css";
import { db } from "../lib/firebase.js";
import { useAuth } from "../lib/auth.jsx";
import { useI18n } from "../lib/i18n.jsx";
import { SUPPORT } from "../lib/config.js";
import { fmtDate, friendly, newest, useQ } from "../lib/data.js";
import {
  SUPPORT_TOPICS,
  maskPhone,
  supportMessage,
  requestMessage,
  waLink,
  waNumberOk,
  clientToExpertMessage,
  expertToClientMessage,
} from "../lib/whatsapp.js";
import { Thread } from "./Consult.jsx";

export const WaIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M20 2H4a2 2 0 0 0-2 2v18l4-4h14a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2z" />
  </svg>
);

export function WhatsAppButton({ href, children }) {
  return href ? (
    <a className="wa-btn" href={href} target="_blank" rel="noopener noreferrer">
      <WaIcon />
      {children}
    </a>
  ) : (
    <span className="wa-btn" aria-disabled="true">
      <WaIcon />
      {children}
    </span>
  );
}

export function WhatsAppSupport() {
  const { user } = useAuth();
  const { t } = useI18n();
  if (!waNumberOk(SUPPORT.whatsapp)) {
    return (
      <p className="text-sm text-white/70">
        {t("The platform's WhatsApp support number has not been added yet. The administrator sets it in")}{" "}
        <code>src/lib/config.js</code>.
      </p>
    );
  }
  return (
    <div>
      <p className="mb-2 text-sm">{t("Choose a topic. WhatsApp opens with the message ready to send.")}</p>
      <div className="wa-topics">
        {SUPPORT_TOPICS.map((topic) => (
          <WhatsAppButton key={topic} href={waLink(SUPPORT.whatsapp, supportMessage(user, topic, t))}>
            {t(topic)}
          </WhatsAppButton>
        ))}
      </div>
    </div>
  );
}

const Safety = () => {
  const { t } = useI18n();
  return (
    <div className="panel">
      <h2 className="font-display text-xl font-semibold text-goldhi">{t("Stay safe on WhatsApp")}</h2>
      <ul className="mt-2 ml-5 list-disc space-y-1 text-sm">
        <li>{t("Never send your password or a one-time code, even to someone who says they work for the platform.")}</li>
        <li>{t("WhatsApp chats happen outside this website. They are not moderated or recorded here.")}</li>
        <li>{t("For an emergency such as a collapse or someone trapped, call 999 or 112. Do not wait for a WhatsApp reply.")}</li>
      </ul>
    </div>
  );
};

function AcceptedRow({ r, side }) {
  const { t } = useI18n();
  const [openChat, setOpenChat] = useState(false);
  const isClient = side === "client";
  const waNum = isClient ? r.waNumber : r.clientWhatsapp;
  const waText = isClient
    ? clientToExpertMessage(r.ref, r.service, t)
    : expertToClientMessage(r.ref, r.service, t);
  const waHref = waLink(waNum, waText);
  const title = isClient
    ? `${r.expertName || t("Expert")}${r.expertFirm ? `, ${r.expertFirm}` : ""}`
    : r.partiesAlias || t("Client");

  return (
    <li className="wa-row">
      <span>
        <b className="text-goldhi">{title}</b>
        <br />
        <span className="text-sm text-moss">
          {r.ref} · {t(r.service)} · {fmtDate(r.createdAt)}
        </span>
      </span>
      <div className="flex flex-wrap gap-2">
        <WhatsAppButton href={waHref}>{isClient ? t("Open WhatsApp") : t("WhatsApp client")}</WhatsAppButton>
        <button
          type="button"
          className="btn bg-white/15 glow"
          onClick={() => setOpenChat((v) => !v)}
          aria-expanded={openChat}
        >
          {openChat ? t("Hide messages") : t("Message on platform")}
        </button>
      </div>
      {openChat && (
        <div className="col-span-2 mt-2 w-full">
          <Thread id={r.id} open={r.status === "accepted"} request={r} />
        </div>
      )}
    </li>
  );
}

function MemberSide() {
  const { user } = useAuth();
  const { t } = useI18n();
  const { data, error } = useQ(
    () => query(collection(db, "requests"), where("minerId", "==", user.uid)),
    [user.uid]
  );
  const reachable = [...(data || [])]
    .filter((r) => r.status === "accepted" && (r.waNumber || r.whatsapp))
    .sort(newest);

  return (
    <section className="pop space-y-5">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("WhatsApp")}</h1>

      <div className="panel">
        <h2 className="mb-2 font-display text-xl font-semibold text-goldhi">{t("Chat with platform support")}</h2>
        <WhatsAppSupport />
      </div>

      <div className="panel">
        <h2 className="mb-2 font-display text-xl font-semibold text-goldhi">{t("Chat with your experts")}</h2>
        {error && <p role="alert" className="mb-2 rounded-lg bg-red-100 p-3 text-red-800">{error}</p>}
        {data && !reachable.length && (
          <p className="wa-note">
            {t("No experts yet. When an expert accepts your request (and has turned WhatsApp on), they appear here. You can always message them inside the platform regardless of WhatsApp.")}
          </p>
        )}
        <ul className="space-y-3">
          {reachable.map((r) => (
            <AcceptedRow key={r.id} r={r} side="client" />
          ))}
        </ul>
        {reachable.length > 0 && (
          <p className="wa-note mt-2">
            {t("You have two ways to reach an expert on each accepted request: open WhatsApp, or open the in-platform messages (safer and recorded here).")}
          </p>
        )}
      </div>

      <Safety />
    </section>
  );
}

function ExpertSide() {
  const { user } = useAuth();
  const { t } = useI18n();
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const on = !!user.expert?.whatsapp;
  const { data } = useQ(
    () => query(collection(db, "requests"), where("expertId", "==", user.uid)),
    [user.uid]
  );
  const shared = (data || []).filter((r) => r.waNumber).length;
  const accepted = [...(data || [])].filter((r) => r.status === "accepted").sort(newest);

  const toggle = async () => {
    setBusy(true);
    setErr("");
    try {
      await updateDoc(doc(db, "experts", user.uid), { whatsapp: !on });
    } catch (e) {
      setErr(friendly(e, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="pop space-y-5">
      <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text">{t("WhatsApp")}</h1>

      <div className="panel space-y-3">
        <h2 className="font-display text-xl font-semibold text-goldhi">{t("Let clients reach you on WhatsApp")}</h2>
        <p className="text-sm">
          {t("When this is on, a client whose request you accept sees a \"Start WhatsApp chat\" button that opens WhatsApp with your number:")}{" "}
          <b>{maskPhone(user.phone, t)}</b>. {t("Nobody else sees your number, and it applies only to requests you accept after turning this on.")}
        </p>
        <div className="flex items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-label={t("WhatsApp contact")}
            className="wa-switch"
            onClick={toggle}
            disabled={busy}
          />
          <span className="font-semibold">{on ? t("WhatsApp is ON") : t("WhatsApp is OFF")}</span>
        </div>
        {err && <p role="alert" className="rounded-lg bg-red-100 p-3 text-red-800">{err}</p>}
        <p className="wa-note">
          {shared} {t("accepted request(s) currently let the client open WhatsApp.")}
        </p>
      </div>

      <div className="panel">
        <h2 className="mb-2 font-display text-xl font-semibold text-goldhi">{t("Your accepted clients")}</h2>
        {!accepted.length && (
          <p className="wa-note">
            {t("No accepted requests yet. Once you accept a request under Available Clients, the client appears here so you can WhatsApp them (if they gave a number on the form) or message them on the platform.")}
          </p>
        )}
        <ul className="space-y-3">
          {accepted.map((r) => (
            <AcceptedRow key={r.id} r={r} side="expert" />
          ))}
        </ul>
      </div>

      <div className="panel">
        <h2 className="mb-2 font-display text-xl font-semibold text-goldhi">{t("Chat with platform support")}</h2>
        <WhatsAppSupport />
      </div>

      <Safety />
    </section>
  );
}

export default function WhatsApp() {
  const { user } = useAuth();
  return user.role === "expert" ? <ExpertSide /> : <MemberSide />;
}