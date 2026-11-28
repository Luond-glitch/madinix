import { useEffect, useRef, useState } from "react";
import { RecaptchaVerifier, deleteUser, signInWithPhoneNumber, signOut } from "firebase/auth";
import { httpsCallable } from "firebase/functions";
import { auth, functions } from "../lib/firebase.js";
import { friendly } from "../lib/data.js";
import { normalizePhone, phoneOk, pwProblem, toFirebasePw } from "../lib/pw.js";

// Reset by phone: 1) Firebase texts a code, 2) the code proves the number is yours, 3) a Cloud Function sets the new password.
export default function PhoneReset({ onDone }) {
  const [step, setStep] = useState("phone"); const [phone, setPhone] = useState(""); const [code, setCode] = useState("");
  const [pw, setPw] = useState(""); const [pw2, setPw2] = useState(""); const [busy, setBusy] = useState(false); const [msg, setMsg] = useState("");
  const conf = useRef(null); const verifier = useRef(null);
  useEffect(() => () => { verifier.current?.clear?.(); if (auth.currentUser?.providerData.some((p) => p.providerId === "phone")) deleteUser(auth.currentUser).catch(() => {}); }, []);

  const run = (fn) => async (e) => { e.preventDefault(); setBusy(true); setMsg(""); try { await fn(); } catch (x) { setMsg(x.code?.startsWith("auth/") ? "That did not work. Check the number or code and try again." : friendly(x)); } finally { setBusy(false); } };
  const send = run(async () => {
    if (!phoneOk(phone)) throw new Error("Enter a valid phone number, for example 0712345678 or +254712345678.");
    verifier.current?.clear?.(); verifier.current = new RecaptchaVerifier(auth, "recaptcha-box", { size: "invisible" });
    conf.current = await signInWithPhoneNumber(auth, normalizePhone(phone), verifier.current); setStep("code");
  });
  const verify = run(async () => { await conf.current.confirm(code.trim()); setStep("password"); });
  const save = run(async () => {
    if (pw !== pw2) throw new Error("Passwords do not match.");
    const bad = pwProblem(pw, "expert"); if (bad) throw new Error(bad);
    await httpsCallable(functions, "resetPasswordByPhone")({ newPassword: toFirebasePw(pw) });
    await signOut(auth).catch(() => {}); setStep("done"); onDone?.();
  });

  return (
    <div className="space-y-4">
      <div id="recaptcha-box" />
      {step === "phone" && <form onSubmit={send} className="space-y-3"><p>We will text a code to the phone number on your account.</p>
        <div><label htmlFor="pr" className="label">Phone number</label><input id="pr" type="tel" required className="field" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" /></div>
        <button className="btn btn-green w-full" disabled={busy}>{busy ? "Sending…" : "Send code"}</button></form>}
      {step === "code" && <form onSubmit={verify} className="space-y-3"><p>Enter the 6-digit code we sent to {normalizePhone(phone)}.</p>
        <div><label htmlFor="pc" className="label">Code</label><input id="pc" inputMode="numeric" required className="field" value={code} onChange={(e) => setCode(e.target.value)} autoComplete="one-time-code" /></div>
        <button className="btn btn-green w-full" disabled={busy}>{busy ? "Checking…" : "Verify code"}</button></form>}
      {step === "password" && <form onSubmit={save} className="space-y-3"><p>Number confirmed. Choose a new password (at least 6 characters including one special character).</p>
        <div><label htmlFor="pn" className="label">New password</label><input id="pn" type="password" required className="field" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></div>
        <div><label htmlFor="pn2" className="label">Confirm password</label><input id="pn2" type="password" required className="field" value={pw2} onChange={(e) => setPw2(e.target.value)} autoComplete="new-password" /></div>
        <button className="btn btn-green w-full" disabled={busy}>{busy ? "Saving…" : "Save new password"}</button></form>}
      {step === "done" && <p className="rounded-lg bg-moss p-3 font-medium text-canopy">Password updated. You can sign in now.</p>}
      {msg && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm font-medium text-red-800">{msg}</p>}
    </div>
  );
}
