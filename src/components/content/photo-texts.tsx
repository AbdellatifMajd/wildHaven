"use client";

import { useTranslation } from "react-i18next";
import type { ContentLocale, ImageAlts } from "@/modules/shared/content.schema";
import { TextField } from "./text-field";

const DESCRIPTION = { kind: "line", max: 191 } as const;

type PhotoTextsProps = {
  /** Languages to describe it in: see `useFormLanguages`. */
  locales: readonly ContentLocale[];
  texts?: ImageAlts[string];
  idOf: (locale: ContentLocale) => string;
  errorOf: (locale: ContentLocale) => string | undefined;
  onChange: (locale: ContentLocale, text: string) => void;
};

/** What a photo shows. The choice of the language is far above: the label names it, unless it is the one of the dashboard. */
export function PhotoTexts({ locales, texts, idOf, errorOf, onChange }: PhotoTextsProps) {
  const { t, i18n } = useTranslation("experiences");

  return locales.map((locale) => (
    <TextField
      key={locale}
      id={idOf(locale)}
      label={
        i18n.language.startsWith(locale)
          ? t("form.photos.description")
          : t("form.photos.descriptionIn", { language: t(`languages.in.${locale}`) })
      }
      spec={DESCRIPTION}
      value={texts?.[locale] ?? ""}
      onChange={(value) => onChange(locale, value as string)}
      lang={locale}
      error={errorOf(locale)}
    />
  ));
}
