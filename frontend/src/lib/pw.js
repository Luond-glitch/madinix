// Firebase Authentication refuses passwords shorter than 6 characters.
// Expert logins use the EIA licence number (often 3+ digits, no special chars),
// so the suffix pushes it over the floor. It adds NO security.
export const PW_SUFFIX = "~nexmine";
export const toFirebasePw = (pw) => String(pw) + PW_SUFFIX;

export const MINPW = { miner: 4, expert: 6, researcher: 4, admin: 10 };

// Expert portal is exempt from the "special character" rule (licences are digits).
export const pwProblem = (pw, role) => {
  if (role === "expert") {
    return !pw || pw.trim().length < 3
      ? "Enter your EIA licence number (at least 3 characters)."
      : "";
  }
  return pw.length < (MINPW[role] ?? 6) || !/[^A-Za-z0-9\s]/.test(pw)
    ? `Use at least ${MINPW[role] ?? 6} characters and include one special character, for example @ # ! ? $ %.`
    : "";
};

// Miners sign in with a username -> private non-deliverable email.
export const MINER_DOMAIN = "miners.example.com";
export const minerEmail = (username) => `${username.trim().toLowerCase()}@${MINER_DOMAIN}`;
export const USERNAME_OK = /^[A-Za-z0-9_.]{3,40}$/;

export function normalizePhone(p = "") {
  const d = p.replace(/[^\d+]/g, "");
  const digits = d.replace(/^\+/, "");
  if (digits.startsWith("254")) return `+${digits}`;
  if (digits.startsWith("0")) return `+254${digits.slice(1)}`;
  return (d.startsWith("+") ? "+" : "") + digits;
}
export const phoneOk = (p) => /^\+[0-9]{9,15}$/.test(normalizePhone(p));

// Normalised key for licence uniqueness check.
export const licenceKey = (raw = "") =>
  raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-");