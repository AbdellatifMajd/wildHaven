"use client";

import { useMemo } from "react";
import { EXPERIENCE_PAGE_TEXTS, EXPERIENCE_TEXTS } from "@/modules/experiences/experience.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { ExperienceForm } from "../experiences/form/model";
import type { DestinationRef } from "./linked";
import type { PreviewPage } from "./message";
import { PreviewPanel } from "./preview-panel";
import { progressIn } from "./progress";
import { toTripRow } from "./trip-row";

const NONE: readonly DestinationRef[] = [];

/** The public page of the experience being filled in, before anything is saved. */
export function ExperiencePreview({
  form,
  locale,
  destinations = NONE,
}: {
  form: ExperienceForm;
  locale: ContentLocale;
  /** Every destination: the page names those of the experience once they are published. */
  destinations?: readonly DestinationRef[];
}) {
  const page = useMemo<PreviewPage>(
    () => ({
      kind: "experience",
      row: toTripRow(form),
      places: destinations.filter(({ id, published }) => published && form.destinationIds.includes(id)),
    }),
    [form, destinations],
  );
  // The name is borrowed from another language until the English one is written.
  const row = { ...page.row, title: form.texts.en.title };
  return <PreviewPanel page={page} locale={locale} progress={(shown) => progressIn(row, EXPERIENCE_TEXTS, EXPERIENCE_PAGE_TEXTS, shown)} />;
}
