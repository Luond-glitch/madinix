import { useState } from "react";
import ChatPanel from "./ChatPanel.jsx";
import { useI18n } from "../lib/i18n.jsx";

export default function FloatingChat({ portal, setView }) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();

  const starter = portal === "researcher" 
    ? "Hello. Ask me about mineral mining, environmental impacts, EIA or sustainable mining."
    : "Hello. Ask me anything about responsible mining, safety, EIA or Kenyan environmental rules. I can also navigate you to any page on this platform.";

  return (
    <>
      {/* Floating Button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-6 right-6 z-50 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-goldhi to-gold text-canopy shadow-[0_4px_20px_rgba(255,215,0,0.4)] transition hover:scale-105"
        aria-label="Open AI Assistant"
      >
        {open ? (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        ) : (
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 10h.01M12 10h.01M16 10h.01"/></svg>
        )}
      </button>

      {/* Chat Window */}
      {open && (
        <div className="fixed bottom-24 right-6 z-50 w-full max-w-[400px] shadow-2xl animate-in slide-in-from-bottom-5">
          <ChatPanel 
            title={t(portal === "researcher" ? "AI Research Assistant" : "AI Mining Assistant")} 
            starter={t(starter)} 
            portal={portal} 
            setView={(v) => { setView(v); setOpen(false); }} 
            isFloating={true}
          />
        </div>
      )}
    </>
  );
}