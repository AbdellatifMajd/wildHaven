"use client";

import { useTranslation } from "react-i18next";
import { getDictionary } from "@/components/site/i18n";
import { EXPERIENCE_LEVELS } from "@/modules/experiences/experience.schema";
import { RadioOptions } from "@/components/shared/radio-options";
import type { ExperienceFormApi } from "./use-experience-form";

/** The difficulty, with the words that the visitors read and what each level means. */
export function LevelField({ api: { form, errors, fieldId, set } }: { api: ExperienceFormApi }) {
  const { t, i18n } = useTranslation("experiences");
  const names = getDictionary(i18n.language.startsWith("en") ? "en" : "fr").levels;

  return (
    <RadioOptions
      id={fieldId("level")}
      label={t("form.fields.level")}
      options={EXPERIENCE_LEVELS.map((level) => ({
        value: level,
        label: names[level] || t("form.levels.none"),
        description: t(`form.levels.${level}`),
      }))}
      value={EXPERIENCE_LEVELS.find((level) => level === form.level) ?? null}
      onChange={(level) => set("level", level)}
      error={errors.level}
    />
  );
}
