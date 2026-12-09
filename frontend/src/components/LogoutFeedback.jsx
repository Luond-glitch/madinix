import { useEffect, useRef, useState } from "react";
import { useAuth } from "../lib/auth.jsx";
import { submitFeedback, ui } from "../lib/community.js";

/**
 * Rating pop-up shown at logout - only until the user has rated once.
 * Dashboard decides whether to open it (see hasRated). `onDone` performs the real logout.
 * The user is still signed in while it is open, so the rating is saved under their account.
 */
export default function LogoutFeedback({ open, portal, onDone }) {
  const { user } = useAuth();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [message, setMessage] = useState("");
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const firstStar = useRef(null);

  useEffect(() => {
    if (!open) return;
    setRating(0); setHover(0); setMessage(""); setReply(""); setError("");
    setTimeout(() => firstStar.current?.focus(), 0);
  }, [open]);

  if (!open) return null;

  async function send() {
    setBusy(true); setError("");
    try { setReply(await submitFeedback({ rating, message, portal }, user)); }
    catch (e) { console.error(e); setError("We couldn't save that. Try again, or skip."); }
    finally { setBusy(false); }
  }

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-black/70 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="fb-title"
           className="pop w-full max-w-md rounded-2xl border border-gold/40 bg-canopy p-6 text-white shadow-2xl">
        {!reply ? (
          <>
            <h2 id="fb-title" className="font-display text-2xl font-extrabold text-goldhi">How was Madinix?</h2>
            <p className="mt-1 text-white/70">Rate us once and we won't ask again.</p>

            <div role="radiogroup" aria-label="Rating" className="my-4 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} ref={n === 1 ? firstStar : null} type="button" role="radio"
                        aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`}
                        onMouseEnter={() => setHover(n)} onMouseLeave={() => setHover(0)} onClick={() => setRating(n)}
                        className={`p-1 text-4xl leading-none transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${(hover || rating) >= n ? "text-goldhi" : "text-white/30"}`}>
                  ★
                </button>
              ))}
            </div>

            <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000}
                      aria-label="Your message" placeholder="Anything you'd like to tell us? (optional)"
                      className="field min-h-[100px] w-full" />
            {error && <p role="alert" className="mt-2 rounded bg-red-200 px-3 py-2 text-sm font-semibold text-red-900">{error}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              <button className={ui.btn} disabled={!rating || busy} onClick={send}>{busy ? "Sending…" : "Send feedback"}</button>
              <button className={ui.ghost} onClick={onDone}>Skip and log out</button>
            </div>
          </>
        ) : (
          <>
            <h2 id="fb-title" className="font-display text-2xl font-extrabold text-goldhi">Thank you!</h2>
            <p role="status" className="my-4 rounded-lg bg-white/10 p-4 leading-relaxed">{reply}</p>
            <button className={ui.btn} onClick={onDone}>Log out</button>
          </>
        )}
      </div>
    </div>
  );
}
