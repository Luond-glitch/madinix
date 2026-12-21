import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import Backdrop from "../components/Backdrop.jsx";
import PhoneReset from "../components/PhoneReset.jsx";
import { authMessage, useAuth } from "../lib/auth.jsx";
import { MINPW, USERNAME_OK, phoneOk, pwProblem } from "../lib/pw.js";
import { LanguageSwitcher, useI18n } from "../lib/i18n.jsx";
import { PORTALS } from "../lib/portals.js";

function Field({ id, label, type = "text", value, onChange, required, autoComplete, placeholder }) {
  const { t } = useI18n();
  return (
    <div>
      <label htmlFor={id} className="label">{t(label)}</label>
      <input id={id} name={id} type={type} className="field" value={value ?? ""} required={required} autoComplete={autoComplete} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Select({ id, label, value, onChange, options, required }) {
  const { t } = useI18n();
  return (
    <div>
      <label htmlFor={id} className="label">{t(label)}</label>
      <select id={id} className="field" value={value ?? ""} required={required} onChange={(e) => onChange(e.target.value)}>
        <option value="" disabled>{t("Select…")}</option>
        {options.map((o) => <option key={o} value={o}>{t(o)}</option>)}
      </select>
    </div>
  );
}

function PasswordField({ id, label, value, onChange, autoComplete }) {
  const [show, setShow] = useState(false); const { t } = useI18n();
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <div className="relative">
        <input id={id} type={show ? "text" : "password"} className="field pr-20" value={value} required autoComplete={autoComplete} onChange={(e) => onChange(e.target.value)} />
        <button type="button" onClick={() => setShow(!show)} aria-pressed={show} className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-sm font-semibold text-goldhi glow hover:bg-white/10">{show ? t("Hide") : t("Show")}</button>
      </div>
    </div>
  );
}

const GOOGLE_PORTS = ["researcher", "investor"];

export default function AuthPage() {
  const { portal } = useParams();
  const cfg = PORTALS[portal];
  const { user, login, register, sendEmailReset, loginWithGoogle } = useAuth();
  const { t } = useI18n(); const nav = useNavigate();
  const [mode, setMode] = useState("login"); const [f, setF] = useState({}); const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState({ type: "", text: "" });
  const [forgot, setForgot] = useState(false); const [ch, setCh] = useState(portal === "miner" ? "phone" : "email");

  if (!cfg) return <Navigate to="/" replace />;
  if (user && user.role === portal) return <Navigate to={`/${portal}`} replace />;
  const isAdmin = portal === "admin";
  const isExpert = portal === "expert";
  const googleAllowed = GOOGLE_PORTS.includes(portal);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v }));
  const run = async (fn) => { setBusy(true); setMsg({ type: "", text: "" }); try { await fn(); } catch (e) { setMsg({ type: "error", text: authMessage(e, portal) }); } finally { setBusy(false); } };

  const submit = (e) => {
    e.preventDefault();
    run(async () => {
      if (forgot) {
        await sendEmailReset(f.rv).catch((e) => { if (e.code === "auth/network-request-failed") throw e; });
        return setMsg({ type: "ok", text: "If an account matches, a reset link has been sent. Check your inbox and spam folder." });
      }
      if (mode === "login") {
        const secret = isExpert ? (f.licence || "") : (f.password || "");
        await login(portal, f.identifier || "", secret, remember);
        return nav(`/${portal}`);
      }
      if (!isExpert) {
        const bad = pwProblem(f.password || "", portal); if (bad) throw new Error(bad);
        if (f.password !== f.confirm_password) throw new Error("Passwords do not match.");
      } else {
        const bad = pwProblem(f.eia_licence_no || "", "expert"); if (bad) throw new Error(bad);
        if (!f.expert_level) throw new Error("Select your expert level.");
      }
      if (portal === "miner" && !USERNAME_OK.test(f.username || "")) throw new Error("Username: 3 to 40 letters");
      if ((portal !== "researcher" && portal !== "investor" || f.phone) && !phoneOk(f.phone || "")) throw new Error("Enter a valid phone number");
      await register(portal, f); nav(`/${portal}`);
    });
  };

  const googleLogin = () => run(async () => { await loginWithGoogle(portal); nav(`/${portal}`); });

  return (
    <Backdrop src={cfg.bg} tint={0.25}>
      <div className="fixed right-3 top-3 z-30"><LanguageSwitcher /></div>
      <div className="fixed inset-0 z-20 overflow-y-auto"><div className="flex min-h-full items-center justify-center p-3 sm:p-4">
        <section className="pop gold-scroll w-full max-w-lg overflow-y-auto rounded-2xl border border-gold/40 bg-canopy/85 p-5 text-white shadow-2xl shadow-black/40 backdrop-blur-md sm:p-8" style={{ maxHeight: "88vh" }} aria-labelledby="t">
          <Link to="/" className="glow text-sm font-semibold text-goldhi">{t("Back to home")}</Link>
          <h1 id="t" className="mt-2 font-display text-3xl font-extrabold text-goldhi">{t(forgot ? "Reset your password" : cfg.label)}</h1>

          {!forgot && !isAdmin && (
            <div role="tablist" className="mt-4 grid grid-cols-2 rounded-lg bg-white/10 p-1">
              {["login", "register"].map((m) => (
                <button key={m} role="tab" aria-selected={mode === m} onClick={() => { setMode(m); setMsg({}); }} className={`rounded-md py-2 font-semibold transition duration-300 ${mode === m ? "bg-gold text-canopy shadow" : "text-white glow"}`}>
                  {m === "login" ? t("Sign in") : t("Create account")}</button>))}
            </div>)}

          <form onSubmit={submit} className="mt-5 space-y-4" key={`${mode}${forgot}${ch}`}>
            {forgot ? (
              <>
                <p>{ch === "email" ? t("We will send a reset link to your email.") : null}</p>
                <fieldset><legend className="label">{t("Reset by")}</legend>
                  <div className="flex gap-5">{(portal === "miner" ? [["phone", "Phone number"]] : [["email", "Email address"], ["phone", "Phone number"]]).map(([k, l]) => (
                    <label key={k} className="flex items-center gap-2"><input type="radio" name="ch" checked={ch === k} onChange={() => { setCh(k); setF({}); setMsg({}); }} /> {t(l)}</label>))}</div></fieldset>
                {ch === "email" ? <><Field id="rv" label="Email address" type="email" required value={f.rv} onChange={set("rv")} /><p className="text-xs text-white/70">{t("Enter the email address on your account.")}</p></>
                  : <PhoneReset />}
                {portal === "miner" && <p className="text-xs text-white/70">Miner accounts use a username, so they reset by phone.</p>}
              </>
            ) : mode === "login" ? (
              isExpert ? (
                <>
                  <Field id="identifier" label="Professional email address" type="email" required value={f.identifier} onChange={set("identifier")} autoComplete="username" />
                  <Field id="licence" label="Expert license number" type="text" required value={f.licence} onChange={set("licence")} autoComplete="current-password" />
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> {t("Remember me")}</label>
                  </div>
                </>
              ) : (
                <>
                  <Field id="identifier" label={cfg.idLabel} required value={f.identifier} onChange={set("identifier")} autoComplete="username" />
                  <PasswordField id="password" label={t("Password")} value={f.password ?? ""} onChange={set("password")} autoComplete="current-password" />
                  <div className="flex items-center justify-between text-sm">
                    <label className="flex items-center gap-2"><input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} /> {t("Remember me")}</label>
                    <button type="button" onClick={() => { setForgot(true); setF({}); setMsg({}); }} className="glow font-semibold text-goldhi">{t("Forgot password?")}</button>
                  </div>
                </>
              )
            ) : (
              isExpert ? (
                <>
                  {cfg.register.map(([k, label, type, req]) => <Field key={k} id={k} label={label} type={type} required={req} value={f[k]} onChange={set(k)} />)}
                  <Select id="expert_level" label="Expert level" required value={f.expert_level} onChange={set("expert_level")} options={cfg.expertLevels} />
                </>
              ) : (
                <>
                  {cfg.register.map(([k, label, type, req]) => <Field key={k} id={k} label={label} type={type} required={req} value={f[k]} onChange={set(k)} />)}
                  <PasswordField id="password" label={t("Password (at least {n} characters, including one special character such as @ # !)").replace("{n}", MINPW[portal])} value={f.password ?? ""} onChange={set("password")} autoComplete="new-password" />
                  <PasswordField id="confirm_password" label={t("Confirm password")} value={f.confirm_password ?? ""} onChange={set("confirm_password")} autoComplete="new-password" />
                </>
              )
            )}
            {msg.text && <p role="alert" className={`pop rounded-lg p-3 text-sm font-medium ${msg.type === "ok" ? "bg-moss text-canopy" : "bg-red-100 text-red-800"}`}>{msg.text}</p>}
            {!(forgot && ch === "phone") && <button className="btn btn-green w-full" disabled={busy}>{busy ? t("Please wait…") : forgot ? t("Send reset link") : mode === "login" ? t("Sign in") : t("Create account")}</button>}
            {forgot && <button type="button" onClick={() => { setForgot(false); setMsg({}); setF({}); }} className="glow w-full text-sm font-semibold text-goldhi">{t("Back to sign in")}</button>}
          </form>

          {!forgot && googleAllowed && (
            <>
              <div className="my-4 flex items-center gap-3 text-xs text-white/60">
                <span className="h-px flex-1 bg-white/20" />
                {t("or")}
                <span className="h-px flex-1 bg-white/20" />
              </div>
              <button
                type="button"
                onClick={googleLogin}
                disabled={busy}
                className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/30 bg-white px-4 py-2.5 font-semibold text-gray-800 transition hover:bg-gray-100 disabled:opacity-60"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.1V7.06H2.18A11 11 0 0 0 1 12c0 1.77.42 3.45 1.18 4.94l3.66-2.84z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"/>
                </svg>
                {t("Continue with Google")}
              </button>
            </>
          )}
        </section>
      </div></div>
    </Backdrop>
  );
}