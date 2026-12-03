import i18next, { type i18n } from "i18next";
import { initReactI18next } from "react-i18next";
import { NAMESPACES, resources } from "./resources";

export const LANGUAGES = ["fr", "en"] as const;
export type Language = (typeof LANGUAGES)[number];
export const DEFAULT_LANGUAGE: Language = "fr";
const STORAGE_KEY = "wildhaven.language";

export const isLanguage = (value: unknown): value is Language =>
  typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);

/** Stored preference, then the browser language, then French. Browser only. */
export function readPreferredLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLanguage(stored)) return stored;
  } catch {
    // Storage can be unavailable (privacy mode): fall back to the browser language.
  }
  return window.navigator.language.toLowerCase().startsWith("en") ? "en" : DEFAULT_LANGUAGE;
}

export function storeLanguage(language: Language) {
  try {
    window.localStorage.setItem(STORAGE_KEY, language);
  } catch {
    // Non-blocking: the choice simply won't survive a reload.
  }
}

/** Resources are bundled, so initialisation is synchronous (no flash of keys). */
export function createI18n(language: Language): i18n {
  const instance = i18next.createInstance();
  void instance.use(initReactI18next).init({
    lng: language,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: [...LANGUAGES],
    resources,
    ns: NAMESPACES,
    defaultNS: "common",
    interpolation: { escapeValue: false },
    initAsync: false,
    returnNull: false,
  });
  return instance;
}
