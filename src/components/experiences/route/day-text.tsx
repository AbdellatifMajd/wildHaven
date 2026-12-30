"use client";

import { useTranslation } from "react-i18next";
import { TextField } from "@/components/content/text-field";
import { EXPERIENCE_TEXTS } from "@/modules/experiences/experience.texts";
import type { TextSpec } from "@/modules/shared/text-fields";
import type { ExperienceFormApi } from "../form/use-experience-form";
import { MomentsField } from "./moments-field";

/** One entry of the programme. */
const DAY: TextSpec = { kind: "text", max: EXPERIENCE_TEXTS.itinerary.max };

/** What is done on a day, in the language being written. The only day of a trip is told moment by moment. */
export function DayText({ api, day, days }: { api: ExperienceFormApi; day: number; days: number }) {
  const { t } = useTranslation("route");
  const { form, saved, errors, fieldId, locale, setText } = api;
  const { itinerary } = form.texts[locale];
  const path = `texts.${locale}.itinerary.${day - 1}`;
  const props = { id: fieldId(path), value: itinerary[day - 1] ?? "", lang: locale, error: errors[path] };

  /** The days before keep their place, even without a text. */
  const change = (text: string) =>
    setText(
      locale,
      "itinerary",
      Array.from({ length: Math.max(itinerary.length, day) }, (_, index) => (index === day - 1 ? text : (itinerary[index] ?? ""))),
    );

  // Rows are kept as typed: another language or a new save starts from its own text.
  if (days === 1) return <MomentsField key={`${locale}-${saved?.updatedAt}`} {...props} onChange={change} />;
  return <TextField key={path} {...props} label={t("day.text")} spec={DAY} onChange={(value) => change(value as string)} rows={3} />;
}
