"use client";

import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";

const STORAGE_KEY = "wildhaven.writing";
const listeners = new Set<() => void>();
/** Kept here too: the storage can be unavailable (privacy mode). */
let chosen: ContentLocale | null | undefined;

const isLocale = (value: unknown): value is ContentLocale => (CONTENT_LOCALES as readonly unknown[]).includes(value);

function readChoice(): ContentLocale | null {
  if (chosen !== undefined) return chosen;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    chosen = isLocale(stored) ? stored : null;
  } catch {
    chosen = null;
  }
  return chosen;
}

function choose(locale: ContentLocale) {
  chosen = locale;
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Not remembered after a reload, nothing more.
  }
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Language the owner writes in, the same in every form and remembered in this browser; at first, the one of the dashboard. */
export function useWritingLocale(): [ContentLocale, (locale: ContentLocale) => void] {
  const { i18n } = useTranslation();
  const choice = useSyncExternalStore(subscribe, readChoice, () => null);
  return [choice ?? (i18n.language.startsWith("en") ? "en" : "fr"), choose];
}
