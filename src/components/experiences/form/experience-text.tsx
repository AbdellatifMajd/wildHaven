"use client";

import { useTranslation } from "react-i18next";
import { TextField, type TextFieldProps } from "@/components/content/text-field";
import { EXPERIENCE_TEXTS, type ExperienceTextField } from "@/modules/experiences/experience.texts";
import type { ExperienceFormApi } from "./use-experience-form";

type ExperienceTextProps = Pick<TextFieldProps, "hint" | "placeholder" | "required" | "rows"> & {
  api: ExperienceFormApi;
  field: ExperienceTextField;
  /** By default, the name of the field. */
  label?: string;
};

/** A text of the experience, in the language being written. */
export function ExperienceText({ api, field, label, ...props }: ExperienceTextProps) {
  const { t } = useTranslation("experiences");
  const { form, errors, fieldId, setText, locale } = api;
  const path = `texts.${locale}.${field}`;

  return (
    <TextField
      // One control by language: "Undo" never brings back the text of another one.
      key={path}
      {...props}
      id={fieldId(path)}
      label={label ?? t(`form.fields.${field}`)}
      spec={EXPERIENCE_TEXTS[field]}
      value={form.texts[locale][field]}
      onChange={(value) => setText(locale, field, value)}
      lang={locale}
      error={errors[path]}
      errorOf={(entry) => errors[`${path}.${entry}`]}
    />
  );
}
