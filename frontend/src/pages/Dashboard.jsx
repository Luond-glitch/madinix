import { useState } from "react";
import Backdrop from "../components/Backdrop.jsx";
import MapView from "../components/MapView.jsx";
import Search from "../components/Search.jsx";
import Checklist from "../components/Checklist.jsx";
import RehabLog from "../components/RehabLog.jsx";
import Reports from "../components/Reports.jsx";
import { LanguageSwitcher, useI18n } from "../lib/i18n.jsx";
import Education from "../components/Education.jsx";
import ExpertProfile from "../components/ExpertProfile.jsx";
import Support from "../components/Support.jsx";
import { StoriesHub } from "../components/Stories.jsx";
import { Discussions, ResearchLibrary, Topics } from "../components/Research.jsx";
import Guides from "../components/Guides.jsx";
import { ExpertMine, ExpertOpen, MinerRequests } from "../components/Consult.jsx";
import Library from "../components/Library.jsx";
import ExpertDirectory from "../components/ExpertDirectory.jsx";
import { useAuth } from "../lib/auth.jsx";
import { PORTALS } from "../lib/portals.js";
import WhatsApp from "../components/WhatsApp.jsx";
import SuggestLaw from "../components/SuggestLaw.jsx";
import LogoutFeedback from "../components/LogoutFeedback.jsx";
import { hasRated } from "../lib/community.js";
import NemaOffices from "../components/NemaOffices.jsx";
import MiningOffices from "../components/MiningOffices.jsx";
import FloatingChat from "../components/FloatingChat.jsx";
import ChatPanel, { WELCOME } from "../components/ChatPanel.jsx";

// NEW investor components
import InvestorInvestments from "../components/InvestorInvestments.jsx";
import InvestorESG from "../components/InvestorESG.jsx";

const VIEW = {
  "Reports and Records": "reports", "Self-Assessment": "checklist", "Rehabilitation Log": "rehab",
  Map: "map", "Contact and Support": "support", "Mining Education": "edu", "My Services": "profile",
  "Research Discussions": "discuss", "Research Library": "library", "Mining Topics": "topics",
  "Environmental Education": "environment", "Community Stories": "stories", "Share Your Story": "share",
  "My Requests": "requests", "Available Clients": "open", "Consultation Requests": "mine",
  Messages: "mine", Home: "home", Dashboard: "home",
  "AI Mining Assistant": "chat", "AI Research Assistant": "chat", "EIA Experts": "experts",
  "Environmental Regulations": "regs", "Mining Safety": "safety", "Environmental Protection": "environment",
  "Environmental and Mining Authorities": "sites", Authorities: "sites", "Professional Resources": "sites",
  WhatsApp: "whatsapp",
  "Suggest a Law": "suggest",
  "NEMA County Offices": "nema",
  "Mining Regional Offices": "miningOffices",
  "Mining Infrastructure": "infra",
  // NEW investor views
  "My Investments": "investments",
  "ESG & Compliance": "esg",
};

const STATUS = {
  pending: ["Pending verification", "bg-white/20 text-goldhi"],
  verified: ["Active", "bg-gradient-to-b from-goldhi to-gold text-canopy"],
  rejected: ["Verification rejected", "bg-red-200 text-red-900"],
  suspended: ["Suspended", "bg-red-700 text-white"],
};

export default function Dashboard({ portal }) {
  const cfg = PORTALS[portal];
  const { user, logout } = useAuth(); const { t } = useI18n();
  const [view, setView] = useState("home"); const [menu, setMenu] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [q, setQ] = useState(""); const [sq, setSq] = useState("");
  const [target, setTarget] = useState(null);
  const [seed, setSeed] = useState(null);   // {q, n}: a question to send to the assistant
  const [askFeedback, setAskFeedback] = useState(false);

  const name = user.fullName || user.username;
  const st = user.verification && STATUS[user.verification];
  const locked = portal === "expert" && user.verification !== "verified";

  // Send a question to the assistant: opens the chat page and sends it straight away.
  const askAssistant = (question) => { setSeed({ q: question, n: Date.now() }); setView("chat"); };
  const clearSeed = () => setSeed(null);

  const handleLogout = async () => {
    setMenu(false);
    if (await hasRated(user.uid)) logout(); else setAskFeedback(true);
  };

  return (
    <Backdrop src={cfg.bg} tint={0.22}>
      <div className="flex h-screen overflow-hidden">

        {/* SIDEBAR */}
        <aside className={`fixed inset-y-0 left-0 z-50 w-64 transform border-r border-gold/30 bg-canopy/95 backdrop-blur shadow-2xl transition-transform duration-300 ease-in-out md:relative md:translate-x-0 flex flex-col ${mobileNav ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex shrink-0 items-center justify-between p-5 border-b border-gold/20">
            <span className="font-display text-xl font-extrabold text-goldhi cursor-pointer" onClick={() => setView("home")}>
              {t("Responsible Mineral mining")}
            </span>
            <button className="md:hidden text-white/70 hover:text-white" onClick={() => setMobileNav(false)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>

          <nav aria-label="Portal" className="gold-scroll flex-1 overflow-y-auto p-3 space-y-1">
            {cfg.nav.map((item) => {
              const v = item === "My Profile" ? "profile" : VIEW[item];
              const on = v && !(locked && v !== "home" && v !== "profile");
              return (
                <div key={item}>
                  {on ? (
                    <button
                      onClick={() => { setView(v); setMobileNav(false); }}
                      aria-current={view === v ? "page" : undefined}
                      className={`w-full text-left rounded-lg px-4 py-2.5 font-semibold transition duration-200 ${view === v ? "bg-gradient-to-r from-goldhi to-gold text-canopy shadow-md shadow-gold/20" : "glow hover:bg-white/5"}`}
                    >
                      {t(item)}
                    </button>
                  ) : (
                    <span className="block cursor-not-allowed rounded-lg px-4 py-2.5 text-white/40">{t(item)}</span>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {mobileNav && (
          <div className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setMobileNav(false)}></div>
        )}

        {/* MAIN CONTENT */}
        <div className="flex-1 flex flex-col min-w-0 h-full">
          <header className="shrink-0 z-30 border-b border-gold/30 bg-canopy/90 shadow-lg shadow-black/30 backdrop-blur">
            <div className="flex items-center gap-3 px-4 py-2.5">

              <button className="md:hidden p-2 text-white/80 hover:text-white" onClick={() => setMobileNav(true)}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
              </button>

              <form role="search" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2 && !(locked)) { setSq(q.trim()); setView("search"); } }} className="w-full sm:w-64">
                <label htmlFor="gs" className="sr-only">{t("Search the platform")}</label>
                <input id="gs" type="search" value={q} onChange={(e) => setQ(e.target.value)} disabled={locked} placeholder={t("Search laws, experts, stories")} className="field py-1.5 text-sm" />
              </form>

              <div className="ml-auto flex items-center gap-3">
                <LanguageSwitcher />
                <div className="relative">
                  <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu" className="flex items-center gap-2 rounded-full bg-white/10 py-1 pl-1 pr-4 transition hover:bg-white/20">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-b from-goldhi to-gold font-bold text-canopy">{name[0].toUpperCase()}</span>
                    <span className="hidden sm:inline">{name}</span>
                  </button>
                  {menu && (
                    <div role="menu" className="pop absolute right-0 mt-2 w-64 rounded-xl border border-gold/40 bg-canopy p-2 shadow-xl">
                      <p className="px-3 py-2 font-semibold text-goldhi">{name}</p>
                      {st && <p className={`mx-3 mb-2 rounded px-2 py-1 text-sm font-semibold ${st[1]}`}>{t(st[0])}</p>}
                      <button role="menuitem" onClick={handleLogout} className="glow w-full rounded px-3 py-2 text-left font-semibold">{t("Logout")}</button>
                    </div>)}
                </div>
              </div>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-4 sm:p-6" key={view}>
            <div className="mx-auto w-full max-w-7xl">
              {view === "chat" && (
                <ChatPanel
                  title={t(portal === "researcher" ? "AI Research Assistant" : "AI Mining Assistant")}
                  starter={WELCOME}
                  seed={seed}
                  onSeedDone={clearSeed}
                  setView={setView}
                />
              )}
              {view === "discuss" && <Discussions />}
              {view === "library" && <ResearchLibrary />}
              {view === "topics" && <Topics ask={askAssistant} />}

              {view === "experts" && <ExpertDirectory onRequest={(e) => { setTarget(e); setView("requests"); }} />}
              {view === "requests" && <MinerRequests target={target} clearTarget={() => setTarget(null)} />}
              {view === "open" && <ExpertOpen />}
              {view === "mine" && <ExpertMine />}
              {view === "safety" && <Guides topic="safety" />}
              {view === "environment" && <Guides topic="environment" />}
              {view === "stories" && <StoriesHub start="read" />}
              {view === "share" && <StoriesHub start="share" />}
              {view === "map" && <MapView />}
              {view === "reports" && <Reports />}
              {view === "checklist" && <Checklist go={(v) => setView(v)} />}
              {view === "rehab" && <RehabLog />}
              {view === "search" && <Search q={sq} go={(v) => setView(v)} />}
              {view === "support" && <Support />}
              {view === "edu" && <Education />}
              {view === "profile" && <ExpertProfile />}
              {view === "regs" && <Library kind="regulations" />}
              {view === "sites" && <Library kind="sites" />}
              {view === "infra" && <Library kind="infrastructure" />}
              {view === "whatsapp" && <WhatsApp />}
              {view === "suggest" && !locked && <SuggestLaw />}
              {view === "nema" && <NemaOffices />}
              {view === "miningOffices" && <MiningOffices />}

              {/* NEW investor views */}
              {view === "investments" && <InvestorInvestments />}
              {view === "esg" && <InvestorESG />}

              {view === "home" && (
                <section className="panel pop">
                  <h1 className="font-display text-3xl font-extrabold text-goldhi shadow-text sm:text-4xl">{t("Welcome")}, {name}</h1>
                  {st && <p className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-bold ${st[1]}`}>{t("Account status")}: {t(st[0])}</p>}
                  <p className="mt-3 max-w-2xl text-lg text-white">
                    {portal === "miner" && t("Your EIA licence from NEMA comes first, before your mining licence. Use the AI assistant for guidance and EIA Experts to find a verified professional.")}
                    {portal === "expert" && t(user.verification === "verified" ? "You are now active and visible to all the clients." : "Your EIA licence is awaiting review by the administrator. Your profile stays hidden from miners until you are approved.")}
                    {portal === "researcher" && t("Use the AI Research Assistant to explore mining and environmental topics. The library and discussions come next.")}
                    {portal === "investor" && t("Track your mining investments, compliance and ESG performance.")}
                  </p>
                  {!locked && (
                    <div className="mt-5 flex flex-wrap gap-3">
                      <button onClick={() => setView("suggest")} className="rounded-lg bg-white/10 px-4 py-2 font-semibold transition hover:bg-white/20">
                        {t("Give us a suggestion of an environmental conservation, or mining rules or law you would like to be added")}
                      </button>
                      <button onClick={() => setView("nema")} className="rounded-lg bg-white/10 px-4 py-2 font-semibold transition hover:bg-white/20">
                        {t("Find a NEMA County Office")}
                      </button>
                      <button onClick={() => setView("miningOffices")} className="rounded-lg bg-white/10 px-4 py-2 font-semibold transition hover:bg-white/20">
                        {t("Find a Mining Regional Office")}
                      </button>
                    </div>
                  )}
                </section>)}
            </div>
          </main>
        </div>
      </div>

      {view !== "chat" && <FloatingChat portal={portal} setView={setView} seed={seed} onSeedDone={clearSeed} />}
      <LogoutFeedback open={askFeedback} portal={portal} onDone={logout} />
    </Backdrop>
  );
}