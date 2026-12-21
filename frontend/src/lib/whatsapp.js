// WhatsApp click-to-chat helpers. Links look like https://wa.me/<number>?text=<message>.
// This is free and needs no WhatsApp Business account or server. The chat itself happens inside WhatsApp.

// Optional translator. Components pass `t` from useI18n(); if omitted, English is returned.
const tr = (t, key) => (typeof t === "function" ? t(key) : key);

export const waDigits = (n) => {
  const d = String(n || "").replace(/\D/g, "");
  return d.length === 10 && d.startsWith("0") ? `254${d.slice(1)}` : d;
};

export const waNumberOk = (n) => {
  const d = waDigits(n);
  return d.length >= 11 && d.length <= 15;
};

export const waLink = (number, text = "") =>
  waNumberOk(number)
    ? `https://wa.me/${waDigits(number)}${text ? `?text=${encodeURIComponent(text)}` : ""}`
    : null;

export const SUPPORT_TOPICS = [
  "Signing in or my password",
  "Reporting an environmental incident",
  "Permits and EIA questions",
  "Finding an EIA expert",
  "Something else",
];

export const supportMessage = (user, topic, t) => {
  const who =
    user.role === "miner"
      ? tr(t, "miner") + " " + user.username
      : `${tr(t, user.role)} ${user.fullName || ""}`.trim();
  return tr(t, "Hello Madinix support. I am a {who}. Topic: {topic}.")
    .replace("{who}", who)
    .replace("{topic}", tr(t, topic));
};

export const requestMessage = (ref, t) =>
  tr(t, "Hello, this is about request {ref} on the Madinix platform.").replace("{ref}", ref);

export const clientToExpertMessage = (ref, service, t) => {
  const base = tr(t, "Hello, this is about request {ref} on the Madinix platform. You accepted it and I would like to talk.");
  return base.replace("{ref}", ref).replace("{service}", service || "");
};

export const expertToClientMessage = (ref, service, t) => {
  const base = tr(t, "Hello, this is about request {ref} on the Madinix platform. I accepted it and would like to help.");
  return base.replace("{ref}", ref).replace("{service}", service || "");
};

export const maskPhone = (p = "", t) =>
  p.length > 7
    ? `${p.slice(0, 4)} ••• ••• ${p.slice(-3)}`
    : tr(t, "no phone number on your account");