"use client";

import type { ReactNode } from "react";
import { Globe, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { CharacterCounter, FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { BRAND } from "@/components/site/content";
import { ownTitle } from "@/components/site/seo-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { META_DESCRIPTION_MAX, META_TITLE_MAX, type ContentLocale } from "@/modules/shared/content.schema";
import { SITE_URL } from "@/utils/site-url";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import { FoldedSection } from "./folded-section";
import { LanguageTabs } from "./language-tabs";

export type SearchPanelProps = {
  locale: ContentLocale;
  onLocaleChange: (locale: ContentLocale) => void;
  /** Public path of the page in this language: "/fr/treks/mount-toubkal-trek". */
  path: string;
  /** What the owner typed (empty: automatic). */
  metaTitle: string;
  metaDescription: string;
  /** What the site uses when they are empty. */
  automaticTitle: string;
  automaticDescription: string;
  errors: FieldErrors;
  fieldId: (path: string) => string;
  onChange: (field: "metaTitle" | "metaDescription", value: string) => void;
  /** The assistant's button, when it is available. */
  action?: ReactNode;
};

/** "wildhaven.ma › fr › treks › mount-toubkal-trek", as Google writes an address. */
const asGoogleWrites = (path: string) =>
  [SITE_URL ? new URL(SITE_URL).host : window.location.host, ...path.split("/").filter(Boolean)].join(" › ");

/** How the page looks in Google, with its automatic texts; the owner may write others. */
export function SearchPanel({ locale, onLocaleChange, path, action, ...props }: SearchPanelProps) {
  const { t } = useTranslation("content");
  const { metaTitle, metaDescription, automaticTitle, automaticDescription, errors, fieldId, onChange } = props;
  const text = (field: "metaTitle" | "metaDescription") => ({
    id: fieldId(`texts.${locale}.${field}`),
    lang: locale,
    error: errors[`texts.${locale}.${field}`],
    onChange: (value: string) => onChange(field, value),
  });

  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LanguageTabs label={t("search.language")} value={locale} onChange={onLocaleChange} />
        {action}
      </div>
      <GoogleResult
        lang={locale}
        address={asGoogleWrites(path)}
        title={metaTitle.trim() ? ownTitle(metaTitle.trim()) : automaticTitle}
        description={metaDescription.trim() || automaticDescription}
      />
      <FoldedSection
        key={locale}
        heading="h3"
        title={t("search.edit")}
        hint={t("search.editHint")}
        count={[metaTitle, metaDescription].filter((own) => own.trim()).length}
      >
        <SearchText {...text("metaTitle")} name="title" value={metaTitle} automatic={automaticTitle} max={META_TITLE_MAX} />
        <SearchText {...text("metaDescription")} name="description" value={metaDescription} automatic={automaticDescription} max={META_DESCRIPTION_MAX} />
      </FoldedSection>
    </div>
  );
}

type GoogleResultProps = { lang: ContentLocale; address: string; title: string; description: string };

function GoogleResult({ lang, address, title, description }: GoogleResultProps) {
  const { t } = useTranslation("content");
  return (
    <figure className="grid grid-cols-1 gap-2">
      <div className="max-w-2xl rounded-md border p-4">
        <div className="flex items-center gap-2.5 text-xs leading-tight">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-full border bg-muted">
            <Globe className="size-3.5 text-muted-foreground" aria-hidden="true" />
          </span>
          <p className="min-w-0">
            {BRAND}
            <span className="mt-0.5 block break-words text-muted-foreground">{address}</span>
          </p>
        </div>
        {/* The blue of Google's own links. */}
        <p lang={lang} className="mt-2 text-lg leading-snug break-words text-[#1a0dab]">
          {title}
        </p>
        <p lang={lang} className="mt-1 text-13 break-words text-foreground-secondary">
          {description}
        </p>
      </div>
      <figcaption className="text-xs text-muted-foreground">{t("search.note")}</figcaption>
    </figure>
  );
}

type SearchTextProps = {
  id: string;
  name: "title" | "description";
  lang: ContentLocale;
  value: string;
  /** What is used while the field is empty: shown in it. */
  automatic: string;
  max: number;
  error?: string;
  onChange: (value: string) => void;
};

function SearchText({ id, name, lang, value, automatic, max, error, onChange }: SearchTextProps) {
  const { t } = useTranslation("content");
  const length = value.trim().length;
  const message = error ?? (length > max ? t("text.tooLong", { max }) : undefined);
  const control = { ...fieldA11y(id, { error: message, hint: true }), lang, spellCheck: true, placeholder: automatic, value };
  const reset = () => {
    onChange("");
    // The button goes away with the text.
    document.getElementById(id)?.focus();
  };

  return (
    <div className="grid grid-cols-1 justify-items-start gap-1.5">
      <FormField
        id={id}
        className="w-full"
        label={t(`search.${name}`)}
        hint={t(`search.${name}Hint`)}
        error={message}
        aside={<CharacterCounter count={length} max={max} />}
      >
        {name === "title" ? (
          <Input {...control} autoComplete="off" onChange={(event) => onChange(event.target.value)} />
        ) : (
          <GrowingTextarea {...control} minRows={3} onChange={(event) => onChange(event.target.value)} />
        )}
      </FormField>
      {value !== "" && (
        <Button type="button" variant="outline" size="sm" onClick={reset}>
          <Undo2 aria-hidden="true" />
          {t(`search.${name}Reset`)}
        </Button>
      )}
    </div>
  );
}
