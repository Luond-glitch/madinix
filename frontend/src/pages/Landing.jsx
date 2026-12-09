import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Backdrop from "../components/Backdrop.jsx";
import { LanguageSwitcher, useI18n } from "../lib/i18n.jsx";
import { PORTALS } from "../lib/portals.js";

const LEAVES = Array.from({ length: 9 }, (_, i) => ({
  left: `${(i * 11 + 6) % 96}%`,
  size: 14 + (i % 3) * 8,
  fall: 14 + (i % 4) * 5,
  sway: 5 + (i % 3) * 2,
  delay: -i * 2.3,
}));

export default function Landing() {
  const [open, setOpen] = useState(false);
  const { t } = useI18n();
  const navigate = useNavigate();

  // Hidden shortcut: Ctrl + S (Cmd + S on Mac) opens the administrator sign in
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        navigate("/auth/admin");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [navigate]);

  return (
    <Backdrop src="/images/expert-bg.jpg" tint={0.15}>
      {/* Handwriting + display fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;0,800;1,600&family=Inter:wght@300;400;500;600&display=swap');

        .font-handwriting {
          font-family: 'Caveat', 'Segoe Script', cursive;
        }
        .font-display-elegant {
          font-family: 'Playfair Display', Georgia, serif;
        }
        .font-body-clean {
          font-family: 'Inter', system-ui, sans-serif;
        }

        /* Light brown gradient text — headline (lighter for dark bg) */
        .text-brown-gradient {
          background: linear-gradient(135deg, #f5e6c8 0%, #d4a373 45%, #b8845a 80%, #a0522d 100%);
          -webkit-background-clip: text;
          background-clip: text;
          -webkit-text-fill-color: transparent;
          text-shadow: 0 2px 8px rgba(212, 163, 115, 0.25);
        }

        /* Warm light brown — tagline */
        .text-brown-gold {
          color: #e8c9a0;
          text-shadow: 0 1px 6px rgba(160, 82, 45, 0.4);
        }

        /* Light warm brown for body text (readable on deep green) */
        .text-brown-soft {
          color: #e0c9b0;
          text-shadow: 0 1px 3px rgba(40, 25, 10, 0.35);
        }

        /* Cards — deep green glass with light brown border tinge */
        .env-card {
          background: linear-gradient(160deg, rgba(20, 50, 32, 0.82) 0%, rgba(14, 38, 24, 0.9) 100%);
          border: 1px solid rgba(212, 163, 115, 0.4);
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(212, 163, 115, 0.12);
        }
        .env-card:hover {
          border-color: rgba(232, 201, 160, 0.8);
          box-shadow: 0 12px 40px rgba(212, 163, 115, 0.3), inset 0 1px 0 rgba(232, 201, 160, 0.2);
        }

        /* Smooth rise animation */
        @keyframes riseIn {
          from { opacity: 0; transform: translateY(24px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .rise { animation: riseIn 0.9s cubic-bezier(0.22, 1, 0.36, 1) both; }

        @keyframes popIn {
          0% { opacity: 0; transform: scale(0.94) translateY(12px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        .pop { animation: popIn 0.55s cubic-bezier(0.34, 1.56, 0.64, 1) both; }

        /* Leaf fall */
        @keyframes leafFall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 0; }
          10% { opacity: 0.8; }
          100% { transform: translateY(110vh) rotate(360deg); opacity: 0; }
        }
        @keyframes leafSway {
          0%, 100% { margin-left: 0; }
          50% { margin-left: 24px; }
        }
        .leaf {
          position: absolute;
          top: 0;
          animation: leafFall linear infinite, leafSway ease-in-out infinite alternate;
          filter: drop-shadow(0 2px 6px rgba(212, 163, 115, 0.4));
        }

        /* Buttons — light brown / tan on deep green */
        .btn-env {
          background: linear-gradient(135deg, #d4a373 0%, #a0522d 100%);
          color: #142a1c;
          font-weight: 700;
          border-radius: 9999px;
          border: 1px solid rgba(232, 201, 160, 0.55);
          box-shadow: 0 8px 24px rgba(160, 82, 45, 0.45);
          transition: all 0.3s ease;
        }
        .btn-env:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 32px rgba(212, 163, 115, 0.6);
          background: linear-gradient(135deg, #e8bc94 0%, #b8845a 100%);
        }

        /* FULL-PAGE DEEP GREEN + LIGHT BROWN TINGE background */
        .full-page-env {
          position: fixed;
          inset: 0;
          z-index: 1;
          background:
            /* light-brown warm glows woven into the green */
            radial-gradient(circle at 18% 20%, rgba(212, 163, 115, 0.18) 0%, transparent 42%),
            radial-gradient(circle at 82% 78%, rgba(160, 82, 45, 0.16) 0%, transparent 48%),
            radial-gradient(circle at 50% 100%, rgba(232, 201, 160, 0.10) 0%, transparent 55%),
            /* deep green base */
            linear-gradient(165deg, #0a2416 0%, #123a26 32%, #0e2c1c 68%, #071a10 100%);
          overflow-y: auto;
        }

        /* Centered content wrapper */
        .content-wrap {
          position: relative;
          z-index: 10;
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 4rem 1rem;
          text-align: center;
        }
        @media (min-width: 640px) {
          .content-wrap { padding: 4rem 1.5rem; }
        }
      `}</style>

      {/* FULL-PAGE DEEP GREEN background with light brown tinge */}
      <div className="full-page-env">
        {/* Floating leaves — light brown/amber against deep green */}
        <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
          {LEAVES.map((l, i) => (
            <svg
              key={i}
              className="leaf text-amber-200/45"
              width={l.size}
              height={l.size}
              viewBox="0 0 24 24"
              fill="currentColor"
              style={{
                left: l.left,
                animationDuration: `${l.fall}s, ${l.sway}s`,
                animationDelay: `${l.delay}s, ${l.delay}s`,
              }}
            >
              <path d="M20 3C9 3 4 9 4 15c0 2 .6 3.8 1.7 5.3C7 18 9 14 14 12c-4 3-6 6-7 8.5C8.2 21.5 9.8 22 11.5 22 18 22 21 15 20 3z" />
            </svg>
          ))}
        </div>

        {/* Language switcher */}
        <div className="fixed right-3 top-3 z-30">
          <LanguageSwitcher />
        </div>

        {/* Main content — centered, full viewport */}
        <main className="content-wrap mx-auto max-w-4xl">
          {/* Logo */}
          <img
            src="/images/logo.png"
            alt="MadiniX logo"
            className="rise mb-6 h-14 w-auto sm:h-16"
            style={{ animationDelay: ".1s" }}
          />

          {/* Main headline — elegant handwriting, light-brown gradient */}
          <h1
            className="rise font-handwriting text-brown-gradient text-4xl font-bold leading-[1.15] sm:text-5xl md:text-6xl lg:text-7xl"
            style={{ animationDelay: ".3s" }}
          >
            {t("Responsible Mineral Extraction and Environmental Protection Platform")}
          </h1>

          {/* Subheadline — display serif, light warm brown */}
          <p
            className="rise font-display-elegant text-brown-soft mx-auto mt-6 max-w-2xl text-base leading-relaxed sm:text-lg md:text-xl"
            style={{ animationDelay: ".6s" }}
          >
            {t(
              "An intelligent platform connecting miners, environmental experts and researchers to promote safe, sustainable and responsible extraction of the earth's valuable minerals and materials."
            )}
          </p>

          {/* Tagline — handwriting, light brown */}
          <p
            className="rise font-handwriting text-brown-gold mt-4 text-xl font-semibold sm:text-2xl md:text-3xl"
            style={{ animationDelay: ".9s" }}
          >
            {t("Consult before you mine. Protect lives. Protect the environment.")}
          </p>

          {/* CTA */}
          <div className="rise mt-10" style={{ animationDelay: "1.2s" }}>
            <button
              className="btn-env px-8 py-3.5 text-base sm:text-lg"
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {t("Get started")}
            </button>
          </div>

          {/* Portal cards */}
          {open && (
            <div className="mt-10 grid w-full gap-4 sm:grid-cols-3">
              {["miner", "expert", "researcher"].map((k, i) => {
                const p = PORTALS[k];
                return (
                  <Link
                    key={k}
                    to={`/auth/${k}`}
                    style={{ animationDelay: `${i * 110}ms` }}
                    className="pop env-card group rounded-2xl p-5 text-left transition duration-300 hover:-translate-y-1"
                  >
                    <h2 className="font-display-elegant text-lg font-bold text-[#e8c9a0] group-hover:text-white sm:text-xl">
                      {t(p.label)}
                    </h2>
                    <p className="mt-1 text-sm text-[#d4b894]">{t(p.blurb)}</p>
                    <span className="font-handwriting mt-3 inline-block text-base font-semibold text-[#e8bc94] group-hover:text-[#f5e6c8]">
                      {t("Sign in or register")} →
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </main>
      </div>
    </Backdrop>
  );
}