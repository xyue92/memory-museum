import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import en from "../locales/en.json";
import zhCN from "../locales/zh-CN.json";

export const SUPPORTED_LOCALES = ["en", "zh-CN"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

// Language order (docs §8): profiles.locale (set at runtime once signed in)
// → localStorage → navigator.language (anything starting with "zh" → zh-CN).
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      en: { translation: en },
      "zh-CN": { translation: zhCN },
    },
    fallbackLng: "en",
    supportedLngs: SUPPORTED_LOCALES as unknown as string[],
    load: "currentOnly",
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      lookupLocalStorage: "mm.locale",
      caches: ["localStorage"],
      // Map any Chinese variant to zh-CN; everything else falls back to en.
      convertDetectedLanguage: (lng) => (lng.toLowerCase().startsWith("zh") ? "zh-CN" : "en"),
    },
  });

export default i18n;
