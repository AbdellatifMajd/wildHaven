"use client";

import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { TRANSLATION_LOCALES, type TranslationLocale } from "@/modules/experiences/experience.schema";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import {
  TRANSLATION_FIELDS,
  translationKey,
  type ExperienceFormValues,
  type TranslationField,
} from "./experience-form-model";

type ExperienceTranslationsPanelProps = {
  fieldId: (field: string) => string;
  values: ExperienceFormValues;
  errors: FieldErrors;
  setTranslation: (locale: TranslationLocale, field: TranslationField, value: string) => void;
};

/** Multi-line fields; the others are single-line inputs. */
const TEXTAREA_ROWS: Partial<Record<TranslationField, number>> = {
  description: 4,
  itinerary: 8,
  formulas: 3,
  included: 4,
  extras: 3,
  notIncluded: 3,
  details: 8,
  metaDescription: 2,
};
/** Fields whose lines follow the English ones, in the same order. */
const LINE_BY_LINE: readonly TranslationField[] = ["itinerary", "formulas"];

/**
 * "Translations" tab: the French and Spanish texts of the public site (/fr and /es pages).
 * The other tabs hold the English texts; an empty field here shows the English one.
 */
export function ExperienceTranslationsPanel({ fieldId, values, errors, setTranslation }: ExperienceTranslationsPanelProps) {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();

  const label = (field: TranslationField) =>
    field === "metaTitle" || field === "metaDescription" ? tc(`seo.${field}`) : t(`form.fields.${field}`);

  return (
    <div className="grid items-start gap-4">
      <p className="text-sm text-muted-foreground">{t("form.translations.notice")}</p>
      <div className="grid items-start gap-4 @4xl:grid-cols-2">
        {TRANSLATION_LOCALES.map((locale) => (
          <FormSection
            key={locale}
            title={t(`form.translations.${locale}`)}
            description={t(`form.translations.${locale}Description`)}
          >
            {TRANSLATION_FIELDS.map((field) => {
              const key = translationKey(locale, field);
              const id = fieldId(key);
              const rows = TEXTAREA_ROWS[field];
              const hasHint = LINE_BY_LINE.includes(field);
              const common = {
                ...fieldA11y(id, { error: errors[key], hint: hasHint }),
                lang: locale,
                value: values.translations[locale][field],
                // The English text, shown while the field is empty (and on the site too).
                placeholder: values[field],
              };
              return (
                <FormField
                  key={key}
                  id={id}
                  label={label(field)}
                  hint={hasHint ? t("form.translations.lineByLineHint") : undefined}
                  error={errors[key]}
                >
                  {rows ? (
                    <Textarea
                      {...common}
                      rows={rows}
                      onChange={(event) => setTranslation(locale, field, event.target.value)}
                    />
                  ) : (
                    <Input {...common} onChange={(event) => setTranslation(locale, field, event.target.value)} />
                  )}
                </FormField>
              );
            })}
          </FormSection>
        ))}
      </div>
    </div>
  );
}
