// Firebase Authentication refuses passwords shorter than 6 characters. To keep the platform's own rules
// (miner and student 4, expert 6, admin 10) the app adds this fixed suffix before sending a password to Firebase.
// It is public in the code, so it only satisfies the length floor and adds NO security: short passwords stay weak.
// Must match scripts/seed.mjs.
export const PW_SUFFIX = "~nexmine";
export const toFirebasePw = (pw) => pw + PW_SUFFIX;

export const MINPW = { miner: 4, expert: 6, researcher: 4, admin: 10 };
export const pwProblem = (pw, role) =>
  (pw.length < (MINPW[role] ?? 6) || !/[^A-Za-z0-9\s]/.test(pw))
    ? `Use at least ${MINPW[role] ?? 6} characters and include one special character, for example @ # ! ? $ %.` : "";

// Miners sign in with a username, but Firebase needs an email, so the username becomes a private, non-deliverable address.
export const MINER_DOMAIN = "miners.example.com";
export const minerEmail = (username) => `${username.trim().toLowerCase()}@${MINER_DOMAIN}`;
export const USERNAME_OK = /^[A-Za-z0-9_.]{3,40}$/;

export function normalizePhone(p = "") {   // Kenyan numbers become +254XXXXXXXXX
  const d = p.replace(/[^\d+]/g, ""); const digits = d.replace(/^\+/, "");
  if (digits.startsWith("254")) return `+${digits}`;
  if (digits.startsWith("0")) return `+254${digits.slice(1)}`;
  return (d.startsWith("+") ? "+" : "") + digits;
}
export const phoneOk = (p) => /^\+[0-9]{9,15}$/.test(normalizePhone(p));
