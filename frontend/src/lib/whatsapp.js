// WhatsApp click-to-chat helpers. Links look like https://wa.me/<number>?text=<message>.
// This is free and needs no WhatsApp Business account or server. The chat itself happens inside WhatsApp.

export const waDigits = (n) => {
  const d = String(n || "").replace(/\D/g, "");
  return d.length === 10 && d.startsWith("0") ? `254${d.slice(1)}` : d;   // 0712345678 becomes 254712345678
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

export const supportMessage = (user, topic) => {
  const who = user.role === "miner" ? `miner ${user.username}` : `${user.role} ${user.fullName || ""}`.trim();
  return `Hello Madinix support. I am a ${who}. Topic: ${topic}.`;
};

export const requestMessage = (ref) =>
  `Hello, this is about request ${ref} on the Madinix platform.`;

// ✅ New: client-side message (miner/researcher/investor → expert)
export const clientToExpertMessage = (ref, service) =>
  `Hello, this is about request ${ref}${service ? ` (${service})` : ""} on the Madinix platform. You accepted it and I would like to talk.`;

// ✅ New: expert-side message (expert → client)
export const expertToClientMessage = (ref, service) =>
  `Hello, this is about request ${ref}${service ? ` (${service})` : ""} on the Madinix platform. I accepted it and would like to help.`;

export const maskPhone = (p = "") =>
  p.length > 7 ? `${p.slice(0, 4)} ••• ••• ${p.slice(-3)}` : "no phone number on your account";