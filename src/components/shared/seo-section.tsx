"use client";

import type { ReactNode } from "react";
import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { slugify } from "@/lib/slugify";
import { excerpt } from "@/utils/text";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import { AppImage } from "./app-image";
import { CharacterCounter, FormField } from "./form-field";
import { FormSection } from "./form-section";

/** Limits from `metaTitle` / `metaDescription` in the experience and blog schemas. */
export const META_TITLE_MAX = 60;
export const META_DESCRIPTION_MAX = 160;

// The production domain is configuration, not code.
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL;
const PLACEHOLDER_HOST = "www.example.com";

function siteHost() {
  if (!SITE_URL) return PLACEHOLDER_HOST;
  try {
    return new URL(SITE_URL).host;
  } catch {
    return PLACEHOLDER_HOST;
  }
}

export type SeoValues = { slug: string; metaTitle: string; metaDescription: string };

type SeoSectionProps = {
  formId: string;
  values: SeoValues;
  onChange: (field: keyof SeoValues, value: string) => void;
  errors: FieldErrors;
  mode: "create" | "edit";
  /** Slug stored by the backend (edit mode). */
  currentSlug?: string;
  /** Live title and plain-text description of the content, used as fallbacks. */
  title: string;
  fallbackDescription: string;
  /** Indicative public path, e.g. "/experiences/". */
  pathPrefix: string;
  /** Open Graph uploader. */
  ogImageField: ReactNode;
  ogPreviewSrc: string | null;
};

/** Slug, meta tags, Open Graph image and live search/share previews. */
export function SeoSection({
  formId,
  values,
  onChange,
  errors,
  mode,
  currentSlug,
  title,
  fallbackDescription,
  pathPrefix,
  ogImageField,
  ogPreviewSrc,
}: SeoSectionProps) {
  const { t } = useTranslation();
  const host = siteHost();

  // Same rule as the backend: an empty slug is generated from the title on creation.
  const effectiveSlug =
    values.slug.trim() || (mode === "edit" ? (currentSlug ?? "") : slugify(title)) || "…";
  const displayTitle = values.metaTitle.trim() || title.trim() || t("seo.untitled");
  const displayDescription =
    values.metaDescription.trim() || excerpt(fallbackDescription, META_DESCRIPTION_MAX);
  const fieldId = (name: keyof SeoValues) => `${formId}-${name}`;

  return (
    <FormSection title={t("seo.title")} description={t("seo.description")}>
      <div className="grid grid-cols-1 gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="grid content-start gap-4">
          <FormField
            id={fieldId("slug")}
            label={t("seo.slug")}
            hint={t(mode === "create" ? "seo.slugCreateHint" : "seo.slugEditHint")}
            error={errors.slug}
          >
            <Input
              {...fieldA11y(fieldId("slug"), { error: errors.slug, hint: true })}
              value={values.slug}
              onChange={(event) => onChange("slug", event.target.value)}
              placeholder={mode === "edit" ? currentSlug : slugify(title) || undefined}
              autoComplete="off"
              spellCheck={false}
            />
          </FormField>

          <FormField
            id={fieldId("metaTitle")}
            label={t("seo.metaTitle")}
            hint={t("seo.metaTitleHint")}
            error={errors.metaTitle}
            aside={<CharacterCounter count={values.metaTitle.length} max={META_TITLE_MAX} />}
          >
            <Input
              {...fieldA11y(fieldId("metaTitle"), { error: errors.metaTitle, hint: true })}
              value={values.metaTitle}
              onChange={(event) => onChange("metaTitle", event.target.value)}
              placeholder={title || undefined}
            />
          </FormField>

          <FormField
            id={fieldId("metaDescription")}
            label={t("seo.metaDescription")}
            hint={t("seo.metaDescriptionHint")}
            error={errors.metaDescription}
            aside={
              <CharacterCounter count={values.metaDescription.length} max={META_DESCRIPTION_MAX} />
            }
          >
            <Textarea
              {...fieldA11y(fieldId("metaDescription"), { error: errors.metaDescription, hint: true })}
              value={values.metaDescription}
              onChange={(event) => onChange("metaDescription", event.target.value)}
              rows={3}
            />
          </FormField>

          {ogImageField}
        </div>

        <div className="grid w-full max-w-md grid-cols-1 content-start gap-4" aria-live="polite">
          <section aria-label={t("seo.googlePreview")} className="grid grid-cols-1 gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">{t("seo.googlePreview")}</h3>
            <div className="rounded-md border p-3.5">
              <div className="flex items-center gap-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border bg-muted">
                  <Globe className="size-3.5 text-muted-foreground" aria-hidden="true" />
                </span>
                <div className="min-w-0 text-xs leading-tight">
                  <p className="truncate text-foreground">{t("app.name")}</p>
                  <p className="truncate text-muted-foreground">
                    {host} › {pathPrefix.replace(/[/#]/g, "")} › {effectiveSlug}
                  </p>
                </div>
              </div>
              {/* Google's own link colour: this block simulates its result page. */}
              <p className="mt-2 line-clamp-1 text-lg leading-snug text-[#1a0dab]">{displayTitle}</p>
              <p className="mt-1 line-clamp-2 text-13 text-foreground-secondary">
                {displayDescription || (
                  <span className="text-muted-foreground italic">{t("seo.noDescription")}</span>
                )}
              </p>
            </div>
          </section>

          <section aria-label={t("seo.socialPreview")} className="grid gap-2">
            <h3 className="text-xs font-medium text-muted-foreground">{t("seo.socialPreview")}</h3>
            <div className="overflow-hidden rounded-md border">
              <div className="relative aspect-[1.91/1] bg-muted">
                <AppImage
                  src={ogPreviewSrc}
                  alt={t("seo.ogImage")}
                  fallbackLabel={t("seo.noImage")}
                  sizes="384px"
                />
              </div>
              <div className="space-y-1 border-t bg-muted px-3 py-2.5">
                <p className="text-[11px] tracking-wide text-muted-foreground uppercase">{host}</p>
                <p className="line-clamp-1 text-13 font-semibold">{displayTitle}</p>
                {displayDescription && (
                  <p className="line-clamp-1 text-xs text-foreground-secondary">{displayDescription}</p>
                )}
              </div>
            </div>
          </section>

          <p className="text-xs text-muted-foreground">
            {t("seo.simulation")}
            {!SITE_URL && ` ${t("seo.domainNotice")}`}
          </p>
        </div>
      </div>
    </FormSection>
  );
}
