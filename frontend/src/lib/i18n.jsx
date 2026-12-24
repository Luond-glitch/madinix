import { createContext, useContext, useEffect, useState } from "react";
import sw from "../locales/sw.js";
//import Meru from "../locales/Kimeru.js";
import Kikuyu from "../locales/kikuyu.js";
import Kamba from "../locales/Kikamba.js";
import Kisi from "../locales/Kisi.js";
import Luhya from "../locales/luhya.js";
import Dholuo from "../locales/luo.js";
import Kalenjin from "../locales/kalenjin.js";
import Maasai from "../locales/masai.js";
import Hindi from "../locales/hindi.js"
import Chinese from "../locales/chinese.js"

const DICT = { en: {}, sw,Luhya, Kikuyu,Kamba, Kisi, Dholuo, Maasai, Kalenjin, Hindi, Chinese};

export const LANGS = {
  en: "English",
  sw: "Kiswahili",
  Kikuyu: "Kikuyu",
  Kamba: "Kamba",
  Dholuo: "Luo",
  Luhya: "Luhya",
  Chinese: "Chinese",
  Hindi: "Hindi",
  //Maasai: "Maasai",
 // Meru: "Meru",
  
  //Kisi: "Kisii",
  //Kalenjin: "Kalenjin",
  
  
};

const Ctx = createContext({ lang: "en", setLang: () => {}, t: (s) => s });
export const useI18n = () => useContext(Ctx);

export function I18nProvider({ children }) {
  // Force the default language to English on every page load/refresh
  const [lang, setLang] = useState("en");

  useEffect(() => {
    try {
      localStorage.setItem("gp_lang", lang);
    } catch {
      /* storage may be blocked */
    }
    document.documentElement.lang = lang;
  }, [lang]);

  // Dev-time sanity check — remove after confirming all languages load
  if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
    Object.entries(DICT).forEach(([k, v]) => {
      if (!v || Object.keys(v).length === 0) {
        console.warn(`[i18n] Dictionary for "${k}" is empty or undefined.`);
      }
    });
  }

  const t = (s) => DICT[lang]?.[s] ?? s;

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="text-sm">
      <label className="sr-only" htmlFor="lang">
        {t("Language")}
      </label>
      <select
        id="lang"
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        className="rounded bg-white px-2 py-1 text-canopy"
      >
        {Object.entries(LANGS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </select>
    </div>
  );
}