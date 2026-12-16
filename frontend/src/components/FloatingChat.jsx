import { useEffect, useState } from "react";
import ChatPanel, { WELCOME } from "./ChatPanel.jsx";
import { useI18n } from "../lib/i18n.jsx";

export default function FloatingChat({ portal, setView, seed, onSeedDone }) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();

  // When a question is sent to the assistant from anywhere in the app, open the chat window.
  useEffect(() => { if (seed) setOpen(true); }, [seed]);

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-goldhi to-gold text-canopy shadow-[0_4px_20px_rgba(255,215,0,0.4)] transition hover:scale-105 sm:bottom-6 sm:right-6"
        aria-label="Open AI Assistant"
      >
        {open ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/></svg>
        )}
      </button>

      {open && (
        <div className="fixed bottom-[5.5rem] left-2 right-2 z-50 shadow-2xl sm:bottom-24 sm:left-auto sm:right-6 sm:w-full sm:max-w-[400px]">
          <ChatPanel
            title={t(portal === "researcher" ? "AI Research Assistant" : "AI Mining Assistant")}
            starter={WELCOME}
            seed={seed}
            onSeedDone={onSeedDone}
            setView={(v) => { setView(v); setOpen(false); }}
            isFloating={true}
          />
        </div>
      )}
    </>
  );
}