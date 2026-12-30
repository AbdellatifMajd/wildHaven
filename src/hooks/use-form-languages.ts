"use client";

import { useLayoutEffect, useState } from "react";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { useWritingLocale } from "./use-writing-locale";

/**
 * Languages of one form. The one that the form has to open by itself, to show a text, stays in this
 * form and is not remembered: only the owner chooses the language they write in (`setLocale`).
 */
export function useFormLanguages() {
  const [chosen, choose] = useWritingLocale();
  const [shown, showLocale] = useState<ContentLocale | null>(null);
  const [photoLocale, showPhotoLocale] = useState<ContentLocale | null>(null);
  const locale = shown ?? chosen;

  // Pages stay mounted: a form that comes back is in the chosen language.
  useLayoutEffect(() => () => showLocale(null), []);

  return {
    /** Language being written. */
    locale,
    setLocale: (next: ContentLocale) => {
      showLocale(null);
      choose(next);
    },
    /** Opens another language for a while; null: back to the chosen one. */
    showLocale,
    /** A photo is described in the language being written and, once it is asked for, in another one. */
    photoLocales: photoLocale && photoLocale !== locale ? [locale, photoLocale] : [locale],
    showPhotoLocale,
  };
}

export type FormLanguages = ReturnType<typeof useFormLanguages>;
