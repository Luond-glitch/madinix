import { useState } from "react";
import ChatPanel from "./ChatPanel.jsx";
import { useI18n } from "../lib/i18n.jsx";

export default function FloatingChat({ portal, setView }) {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();

  // A rich welcome message with feature highlights and internal action links
  const welcomeMessage = `
Welcome to **MADINIX**! 

I am your AI Mining Assistant. Here is what you can do on this platform:

** Learn & Research**
• [Read Mining Laws & Regulations](view:regs)
• [Explore the Research Library](view:library) and [Discussions](view:discuss)

**Safety & Protection**
• [Access Mining Safety Guides](view:safety)
• [View Environmental Protection](view:environment)

** Community & Maps**
• [View the Community Map](view:map) (report incidents)
• [Find NEMA County Offices](view:nema) & [Mining Regional Offices](view:miningOffices)
• [Read or Share Community Stories](view:stories)

** Expert Services**
• [Find and consult verified EIA Experts](view:experts)
• [Suggest a new Environmental Law](view:suggest)

**What would you like to explore first? You can ask me to take you to any of these pages!**
  `;

  return (
    <>
      {/* Floating Button - Adjusted for mobile */}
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

      {/* Chat Window - Fully responsive */}
      {open && (
        <div className="fixed bottom-[5.5rem] right-2 left-2 z-50 shadow-2xl sm:bottom-24 sm:left-auto sm:right-6 sm:w-full sm:max-w-[400px] animate-in slide-in-from-bottom-5">
          <ChatPanel 
            title={t(portal === "researcher" ? "AI Research Assistant" : "AI Mining Assistant")} 
            starter={welcomeMessage} 
            portal={portal} 
            setView={(v) => { setView(v); setOpen(false); }} 
            isFloating={true}
          />
        </div>
      )}
    </>
  );
}