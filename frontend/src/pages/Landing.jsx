import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LanguageSwitcher, useI18n } from "../lib/i18n.jsx";

       
const HERO_IMAGES = ["/images/hero-1.jpg", "/images/hero-3.jpg", "/images/hero-2.webp", "/images/hero-4.png", "/images/expert-bg.jpg"];

/* Fill these in and they appear in the footer. Empty ones are hidden. */
const CONTACT = {
  email: "novietech160@gmail.com",
  phone: "+254707029633",
  social: { Facebook: "", X: "", LinkedIn: "", YouTube: "" },
};

const NAV = [["Home", "top"], ["How It Works", "how"], ["Resources", "resources"], ["About", "about"], ["Contact", "contact"]];

const PORTAL_CARDS = [
  { k: "miner", icon: "tool", title: "Mineral Miner", desc: "Safety, permits and responsible mining." },
  { k: "researcher", icon: "grad", title: "Student / Researcher", desc: "Research library, learning and discussions." },
  { k: "expert", icon: "expert", title: "Environmental Expert", desc: "Professional profile and consultations." },
];

const FEATURES = [
  { icon: "chat", title: "AI Mining Assistant", desc: "Mining and environmental guidance in English and Kiswahili, available any time.",
    note: "A guidance tool, not a replacement for licensed EIA experts, engineers or regulators." },
  { icon: "doc", title: "Mining laws and regulations", desc: "Kenyan mining and environmental legal resources in one library." },
  { icon: "expert", title: "Verified EIA Experts", desc: "Find qualified professionals and request a consultation. Every licence is checked by an administrator." },
  { icon: "shield", title: "Safety and environmental protection", desc: "Shaft safety, protective equipment and emergency preparedness, plus guidance on water, soil, vegetation, mercury, cyanide and waste." },
  { icon: "grad", title: "Research and education", desc: "Learning resources, a research library and discussions with the community." },
  { icon: "pin", title: "Community map and rehabilitation", desc: "See abandoned pits and environmental incidents, and record your restoration activities." },
];

const STEPS = [
  { title: "Learn", desc: "Explore laws, safety and environmental guides in English and Kiswahili." },
  { title: "Consult", desc: "Ask the AI assistant, then request a verified EIA expert." },
  { title: "Mine Responsibly", desc: "Work safely and legally, and keep your checklists and records up to date." },
  { title: "Restore", desc: "Record rehabilitation work and help map pits and incidents in your area." },
];

const TRUST = [
  { title: "Verified environmental professionals", desc: "Administrators check each EIA licence before an expert appears to miners." },
  { title: "Official resources", desc: "Kenyan mining and environmental laws and authorities, gathered in one place." },
  { title: "Community participation", desc: "Share stories, join discussions and report pits, incidents and restoration on the map." },
  { title: "Privacy protection", desc: "Phone numbers are blocked in public stories and discussions, and consultations can use an alias." },
];

const LINKS = [
  ["NEMA Kenya", "https://www.nema.go.ke"],
  ["Kenya Law", "https://kenyalaw.org"],
  ["State Department for Mining", "https://www.mining.go.ke"],
];

/* ---------------------------------------------------------------- ICONS */
const ICONS = {
  chat: ["M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z"],
  doc: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z", "M14 2v6h6", "M16 13H8", "M16 17H8", "M10 9H8"],
  expert: ["M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M8.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M17 11l2 2 4-4"],
  shield: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z", "M9 12l2 2 4-4"],
  grad: ["M22 10 12 5 2 10l10 5z", "M6 12v5c3 2 9 2 12 0v-5"],
  pin: ["M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z", "M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"],
  tool: ["M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z"],
  whatsapp: ["M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"],
};
const Icon = ({ name, className = "h-6 w-6" }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    {ICONS[name].map((d, i) => <path key={i} d={d} />)}
  </svg>
);

/* ----------------------------------------------------------------- PAGE */
export default function Landing() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const scroller = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const reduce = typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [slide, setSlide] = useState(0);

  // Hidden shortcut: Ctrl + S (Cmd + S on Mac) opens the administrator sign in
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); navigate("/auth/admin"); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  // Image slideshow — automatic, 3 seconds per slide
  useEffect(() => {
    if (reduce) return undefined;
    const id = setInterval(() => setSlide((s) => (s + 1) % HERO_IMAGES.length), 3000);
    return () => clearInterval(id);
  }, [reduce]);

  const go = (id) => (e) => {
    e?.preventDefault();
    setMenu(false);
    document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  const btnGreen = "inline-flex items-center justify-center rounded-full bg-[#2f8f4e] px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-black/30 transition hover:-translate-y-0.5 hover:bg-[#37a45a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  const btnGlass = "inline-flex items-center justify-center rounded-full border border-white/60 bg-white/10 px-7 py-3.5 text-base font-semibold text-white backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  const h2 = "font-display text-3xl font-extrabold text-goldhi sm:text-4xl";

  return (
    <div ref={scroller} onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 40)}
         className="fixed inset-0 overflow-y-auto bg-[#071a10] font-sans text-[#f5ecd9]">
      <style>{`
        @keyframes kenburns { from { transform: scale(1); } to { transform: scale(1.09); } }
        .kb { animation: kenburns 9s ease-out forwards; }
        @keyframes rise { from { opacity: 0; transform: translateY(22px); } to { opacity: 1; transform: none; } }
        .rise { animation: rise .9s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) { .kb, .rise { animation: none; } }
      `}</style>

      {/* ============================ 01 NAVIGATION ============================ */}
      <nav aria-label="Main" className={`sticky top-0 z-40 transition-colors duration-300 ${scrolled || menu ? "bg-[#071a10]/95 shadow-lg shadow-black/40 backdrop-blur" : "bg-gradient-to-b from-black/60 to-transparent"}`}>
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <a href="#top" onClick={go("top")} className="shrink-0">
            <img src="/images/logo.png" alt="MADINIX" className="h-10 w-auto" />
          </a>
          <ul className="ml-6 hidden items-center gap-1 lg:flex">
            {NAV.map(([label, id]) => (
              <li key={id}><a href={`#${id}`} onClick={go(id)} className="rounded-full px-3.5 py-2 font-semibold text-white/90 transition hover:bg-white/10 hover:text-goldhi">{t(label)}</a></li>
            ))}
          </ul>
          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <a href="#portals" onClick={go("portals")} className="hidden rounded-full bg-[#2f8f4e] px-5 py-2 font-bold text-white transition hover:bg-[#37a45a] sm:inline-block">{t("Sign In")}</a>
            <button type="button" className="rounded-lg p-2 text-white hover:bg-white/10 lg:hidden" aria-expanded={menu} aria-label={t("Menu")} onClick={() => setMenu(!menu)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">{menu ? <path d="M18 6 6 18M6 6l12 12" /> : <path d="M3 6h18M3 12h18M3 18h18" />}</svg>
            </button>
          </div>
        </div>
        {menu && (
          <ul className="border-t border-white/10 px-4 pb-4 lg:hidden">
            {NAV.map(([label, id]) => (
              <li key={id}><a href={`#${id}`} onClick={go(id)} className="block rounded-lg px-3 py-3 text-lg font-semibold hover:bg-white/10">{t(label)}</a></li>
            ))}
            <li className="pt-2"><a href="#portals" onClick={go("portals")} className={`${btnGreen} w-full`}>{t("Sign In")}</a></li>
          </ul>
        )}
      </nav>

      {/* ============================== 02 HERO =============================== */}
      <header id="top" className="relative -mt-16 flex min-h-[92vh] items-end overflow-hidden bg-[#0a2416]">
        {HERO_IMAGES.map((src, i) => (
          <div key={src} aria-hidden="true"
               className={`absolute inset-0 bg-cover bg-center transition-opacity duration-[1400ms] ${i === slide ? "kb opacity-100" : "opacity-0"}`}
               style={{ backgroundImage: `url(${src})` }} />
        ))}
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#06180f]/90 via-[#0b2a1a]/60 to-[#0b2a1a]/25" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#071a10] to-transparent" />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 pb-48 pt-36 sm:px-6">
          <p className="rise text-sm font-bold uppercase tracking-[0.25em] text-goldhi" style={{ animationDelay: ".1s" }}>{t("Responsible mining platform for Kenya")}</p>
          <h1 className="rise mt-4 max-w-3xl font-display text-4xl font-extrabold leading-[1.1] text-white sm:text-5xl lg:text-6xl" style={{ animationDelay: ".25s" }}>
            {t("Mine Responsibly. Protect People. Protect the Environment.")}
          </h1>
          <p className="rise mt-5 max-w-xl text-lg leading-relaxed text-[#f5ecd9] sm:text-xl" style={{ animationDelay: ".45s" }}>
            {t("Practical mining and environmental guidance, trusted EIA expertise, and research resources for Kenya's mining communities.")}
          </p>
          <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: ".65s" }}>
            <a href="#resources" onClick={go("resources")} className={btnGreen}>{t("Explore MADINIX")}</a>
            <a href="#how" onClick={go("how")} className={btnGlass}>{t("Discover How It Works")}</a>
          </div>
        </div>

        {/* slideshow dots */}
        <div className="absolute bottom-28 right-4 z-10 flex items-center gap-2 sm:right-8">
          {HERO_IMAGES.map((_, i) => (
            <button key={i} type="button" onClick={() => setSlide(i)} aria-label={`${t("Show slide")} ${i + 1}`} aria-current={i === slide}
                    className={`h-2.5 rounded-full transition-all ${i === slide ? "w-8 bg-goldhi" : "w-2.5 bg-white/50 hover:bg-white/80"}`} />
          ))}
        </div>
      </header>

      <main>
        {/* ========================= 03 LOGIN PORTALS ========================= */}
        <section id="portals" aria-labelledby="portals-h" className="relative z-20 -mt-32 scroll-mt-20 px-4 sm:px-6">
          <h2 id="portals-h" className="sr-only">{t("Choose your portal")}</h2>
          <div className="mx-auto grid max-w-6xl gap-4 md:grid-cols-3">
            {PORTAL_CARDS.map((c) => (
              <Link key={c.k} to={`/auth/${c.k}`}
                    className="group rounded-2xl border border-[#d4a373]/40 bg-[#0c2a1b]/90 p-6 shadow-2xl shadow-black/50 backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-goldhi focus-visible:outline focus-visible:outline-2 focus-visible:outline-goldhi">
                <span className="grid h-12 w-12 place-items-center rounded-full bg-[#2f8f4e]/25 text-goldhi"><Icon name={c.icon} /></span>
                <h3 className="mt-4 font-display text-2xl font-bold text-white">{t(c.title)}</h3>
                <p className="mt-1 text-[#e0cdb0]">{t(c.desc)}</p>
                <span className="mt-5 inline-flex rounded-full bg-[#1be436] px-5 py-2 font-bold text-white transition group-hover:bg-[#37a45a]">{t("Sign in or register")} →</span>
              </Link>
            ))}
          </div>
        </section>

        {/* ======================= 04 WHAT MADINIX OFFERS ======================= */}
        <section id="resources" className="scroll-mt-16 px-4 py-20 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 className={h2}>{t("What MADINIX offers")}</h2>
            <p className="mt-3 max-w-2xl text-lg text-[#e0cdb0]">{t("Everything a mining community needs to work safely, legally and responsibly, in one place.")}</p>
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((f) => (
                <article key={f.title} className="rounded-2xl border border-white/10 bg-white/5 p-6 transition hover:border-goldhi/60 hover:bg-white/10">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-b from-goldhi to-gold text-canopy"><Icon name={f.icon} className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-display text-xl font-bold text-white">{t(f.title)}</h3>
                  <p className="mt-2 leading-relaxed text-[#e0cdb0]">{t(f.desc)}</p>
                  {f.note && <p className="mt-3 rounded-lg bg-goldhi/10 px-3 py-2 text-sm text-goldhi">{t(f.note)}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ========================== 05 HOW IT WORKS ========================== */}
        <section id="how" className="scroll-mt-16 bg-[#0c2a1b] px-4 py-20 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 className={h2}>{t("How MADINIX works")}</h2>
            <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="relative">
                  {i < STEPS.length - 1 && <span aria-hidden="true" className="absolute left-14 top-6 hidden h-px w-[calc(100%-2rem)] bg-gradient-to-r from-goldhi/70 to-transparent lg:block" />}
                  <span className="relative grid h-12 w-12 place-items-center rounded-full bg-gradient-to-b from-goldhi to-gold font-display text-xl font-extrabold text-canopy">{i + 1}</span>
                  <h3 className="mt-4 font-display text-2xl font-bold text-white">{t(s.title)}</h3>
                  <p className="mt-2 leading-relaxed text-[#e0cdb0]">{t(s.desc)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ===================== 06 TRUST AND COMMUNITY ===================== */}
        <section id="about" className="relative scroll-mt-16 overflow-hidden px-4 py-20 sm:px-6 sm:py-24">
          <div aria-hidden="true" className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: `url(${HERO_IMAGES[1]})` }} />
          <div aria-hidden="true" className="absolute inset-0 bg-[#071a10]/80" />
          <div className="relative mx-auto max-w-6xl">
            <h2 className={h2}>{t("Built on trust and community")}</h2>
            <div className="mt-10 grid gap-5 sm:grid-cols-2">
              {TRUST.map((x) => (
                <article key={x.title} className="rounded-2xl border border-white/10 bg-[#0c2a1b]/80 p-6 backdrop-blur">
                  <h3 className="font-display text-xl font-bold text-goldhi">{t(x.title)}</h3>
                  <p className="mt-2 leading-relaxed text-[#e0cdb0]">{t(x.desc)}</p>
                </article>
              ))}
            </div>
            <aside className="mt-8 rounded-2xl border border-goldhi/50 bg-goldhi/10 p-6" role="note">
              <p className="leading-relaxed"><strong className="text-goldhi">{t("Important")}: </strong>{t("The AI assistant is a guidance tool. It does not replace licensed EIA experts, engineers or regulators. For permits and legal decisions, always consult the proper authority.")}</p>
            </aside>
            <div className="mt-12 text-center">
              <p className="font-display text-2xl font-bold text-white sm:text-3xl">{t("Ready to mine responsibly?")}</p>
              <a href="#portals" onClick={go("portals")} className={`${btnGreen} mt-5`}>{t("Choose your portal")}</a>
            </div>
          </div>
        </section>
      </main>

      {/* ============================== 07 FOOTER ============================== */}
      <footer id="contact" className="scroll-mt-16 border-t border-goldhi/30 bg-[#050f09] px-4 py-14 sm:px-6">
        <div className="mx-auto grid max-w-6xl gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <img src="/images/logo.png" alt="MADINIX" className="h-12 w-auto" />
            <p className="mt-4 text-sm leading-relaxed text-[#cdbb9f]">{t("MADINIX promotes safe, sustainable and responsible extraction of minerals through guidance, expertise and community.")}</p>
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-goldhi">{t("About MADINIX")}</h3>
            <ul className="mt-3 space-y-2 text-[#e0cdb0]">
              {[["How It Works", "how"], ["Resources", "resources"], ["Trust and community", "about"]].map(([l, id]) => (
                <li key={id}><a href={`#${id}`} onClick={go(id)} className="hover:text-goldhi hover:underline">{t(l)}</a></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-goldhi">{t("Support")}</h3>
            <ul className="mt-3 space-y-2 text-[#e0cdb0]">
              {CONTACT.email && <li><a href={`mailto:${CONTACT.email}`} className="hover:text-goldhi hover:underline">{CONTACT.email}</a></li>}
              {CONTACT.phone && <li><a href={`tel:${CONTACT.phone.replace(/\s/g, "")}`} className="hover:text-goldhi hover:underline">{CONTACT.phone}</a></li>}
              {!CONTACT.email && !CONTACT.phone && <li className="text-sm">{t("Sign in and open Contact and Support from your dashboard.")}</li>}
            </ul>
            {Object.entries(CONTACT.social).some(([, u]) => u) && (
              <ul className="mt-4 flex flex-wrap gap-3">
                {Object.entries(CONTACT.social).filter(([, u]) => u).map(([n, u]) => (
                  <li key={n}><a href={u} target="_blank" rel="noopener noreferrer" className="rounded-full border border-white/30 px-3 py-1 text-sm hover:border-goldhi hover:text-goldhi">{n}</a></li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <h3 className="font-display text-lg font-bold text-goldhi">{t("Important resources")}</h3>
            <ul className="mt-3 space-y-2 text-[#e0cdb0]">
              {LINKS.map(([l, u]) => <li key={u}><a href={u} target="_blank" rel="noopener noreferrer" className="hover:text-goldhi hover:underline">{l}</a></li>)}
            </ul>
          </div>
        </div>
        <p className="mx-auto mt-10 max-w-6xl border-t border-white/10 pt-6 text-sm text-[#a99a82]">© {new Date().getFullYear()} MADINIX. {t("All rights reserved.")}</p>
      </footer>

      {/* ===================== FLOATING WHATSAPP SUPPORT ===================== */}
      <a
        href="https://wa.me/254707029633"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("Chat with MADINIX support on WhatsApp")}
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-2xl shadow-black/50 ring-2 ring-white/20 transition hover:-translate-y-1 hover:bg-[#1ebe5b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
        </svg>
      </a>
    </div>
  );
}