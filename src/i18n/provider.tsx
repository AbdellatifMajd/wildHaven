"use client";

import { useEffect, useState, type ReactNode } from "react";
import { I18nextProvider } from "react-i18next";
import type { i18n } from "i18next";
import { createI18n, readPreferredLanguage } from "./config";

// Created once per tab, in the browser only, with the stored language.
let browserI18n: i18n | undefined;
const getBrowserI18n = () => (browserI18n ??= createI18n(readPreferredLanguage()));

export function I18nProvider({ children }: { children: ReactNode }) {
  const [instance] = useState(getBrowserI18n);

  // Keep <html lang> in sync for assistive technologies and hyphenation.
  useEffect(() => {
    const syncLang = (language: string) => {
      document.documentElement.lang = language;
    };
    syncLang(instance.language);
    instance.on("languageChanged", syncLang);
    return () => instance.off("languageChanged", syncLang);
  }, [instance]);

  return <I18nextProvider i18n={instance}>{children}</I18nextProvider>;
}
