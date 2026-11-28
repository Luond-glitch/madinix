import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { confirmPasswordReset, verifyPasswordResetCode } from "firebase/auth";
import { auth } from "../lib/firebase.js";
import { pwProblem, toFirebasePw } from "../lib/pw.js";

// Opened from the link in the password-reset email. In the Firebase console set Authentication > Templates > Password reset >
// "Customize action URL" to https://<your-site>/reset so the link lands here (see docs/DEPLOY.md).
export default function ResetPage() {
  const [q] = useSearchParams(); const code = q.get("oobCode");
  const [email, setEmail] = useState(""); const [pw, setPw] = useState(""); const [msg, setMsg] = useState(null);
  useEffect(() => { if (code) verifyPasswordResetCode(auth, code).then(setEmail).catch(() => setMsg({ ok: false, t: "This reset link is invalid or has expired. Request a new one." })); }, [code]);
  const go = async (e) => {
    e.preventDefault();
    const bad = pwProblem(pw, "expert"); if (bad) return setMsg({ ok: false, t: bad });
    try { await confirmPasswordReset(auth, code, toFirebasePw(pw)); setMsg({ ok: true, t: "Password updated. You can sign in now." }); }
    catch { setMsg({ ok: false, t: "This reset link is invalid or has expired. Request a new one." }); }
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-canopy p-4">
      <form onSubmit={go} className="pop w-full max-w-md space-y-4 rounded-2xl border border-gold/40 bg-canopy/90 p-8">
        <h1 className="font-display text-2xl font-extrabold text-goldhi">Set a new password</h1>
        {!code && <p>Open the link from the email we sent you. If you have none, go back and choose "Forgot password?".</p>}
        {code && <>
          {email && <p className="text-sm">Account: {email}</p>}
          <p className="text-sm">Use at least 6 characters and include one special character, for example @ # ! ? $ %.</p>
          <div><label htmlFor="np" className="label">New password</label><input id="np" type="password" className="field" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="new-password" /></div>
          <button className="btn btn-green w-full">Save password</button></>}
        {msg && <p role="alert" className={`rounded-lg p-3 text-sm ${msg.ok ? "bg-moss text-canopy" : "bg-red-100 text-red-800"}`}>{msg.t}</p>}
        <Link to="/" className="glow block text-center text-sm font-semibold text-goldhi">Go to home</Link>
      </form>
    </main>
  );
}
