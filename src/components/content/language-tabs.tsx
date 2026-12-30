"use client";

import { useId } from "react";
import { useTranslation } from "react-i18next";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { cn } from "@/utils/cn";

export type LanguageTabsProps = {
  value: ContentLocale;
  onChange: (locale: ContentLocale) => void;
  /** Texts still to be written, by language: a small count next to it. */
  missing?: Partial<Record<ContentLocale, number>>;
  /** "Je rédige en" by default. */
  label?: string;
};

/** Order of the languages where the owner chooses one: theirs first. */
export const WRITING_LOCALES: readonly ContentLocale[] = ["fr", "en", "es"];

/** "Je rédige en : Français · English · Español": radio buttons, so the arrow keys work. */
export function LanguageTabs({ value, onChange, missing = {}, label }: LanguageTabsProps) {
  const { t } = useTranslation("content");
  const name = useId();

  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
      <legend className="float-left text-13 font-medium text-foreground-secondary">{label ?? t("writing.label")}</legend>
      <div className="flex max-w-full rounded-md border bg-muted p-0.5">
        {WRITING_LOCALES.map((locale) => (
          <label
            key={locale}
            className={cn(
              "relative flex min-h-7 cursor-pointer items-center gap-1.5 rounded-sm border border-transparent px-2.5 text-13 font-medium text-foreground-secondary transition-colors duration-150 hover:text-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40 touch:min-h-11",
              locale === value && "border-border bg-background text-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              value={locale}
              checked={locale === value}
              onChange={() => onChange(locale)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            <span lang={locale}>{t(`languages.${locale}`)}</span>
            {!!missing[locale] && <MissingCount count={missing[locale]} />}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The number alone on a phone, with its words elsewhere and for a screen reader. */
function MissingCount({ count }: { count: number }) {
  const { t } = useTranslation("content");
  const label = t("writing.missing", { count });
  return (
    <span title={label} className="rounded-sm bg-selected px-1 text-xs leading-4.5 font-normal tabular-nums">
      <span aria-hidden="true">
        <span className="sm:hidden">{count}</span>
        <span className="max-sm:hidden">{t("writing.toWrite", { count })}</span>
      </span>
      <span className="sr-only">({label})</span>
    </span>
  );
}
