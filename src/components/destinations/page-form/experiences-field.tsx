"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { RowsField } from "@/components/experiences/form/rows-field";
import { Badge } from "@/components/ui/badge";
import { namesOf } from "@/modules/shared/names";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import type { PageForm, SavedPage } from "./page-model";
import type { PageFormApi } from "./use-page-form";

const TYPES = ["TOUR", "EXCURSION"] as const;

type ExperiencesFieldProps<F extends PageForm, D extends SavedPage> = { api: PageFormApi<F, D>; label: string };

/** The experiences that the page leads to: the treks, then the excursions, in the order of the site. */
export function ExperiencesField<F extends PageForm, D extends SavedPage>({ api, label }: ExperiencesFieldProps<F, D>) {
  const { t } = useTranslation("destinations");
  const { t: tContent } = useTranslation("content");
  const { data: experiences = [], isLoading } = useGetExperiencesQuery();
  const { form, locale, errors, fieldId, set } = api;
  const id = fieldId("experienceIds");
  const chosen = form.experienceIds;

  const toggle = (experience: string, isChosen: boolean) =>
    set("experienceIds", (isChosen ? [...chosen, experience] : chosen.filter((other) => other !== experience)) as F["experienceIds"]);

  if (!isLoading && experiences.length === 0) {
    return (
      <p id={id} tabIndex={-1} className="text-13 text-foreground-secondary outline-none">
        {t("page.experiences.none")}{" "}
        <Link
          href="/admin/experiences"
          className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          {t("page.experiences.open")}
        </Link>
      </p>
    );
  }

  return (
    <RowsField id={id} label={label} error={errors.experienceIds}>
      <div className="@container grid grid-cols-1 gap-3">
        {TYPES.map((type) => {
          const rows = experiences.filter((experience) => experience.type === type);
          if (rows.length === 0) return null;
          return (
            <div key={type} role="group" aria-labelledby={`${id}-${type}`} className="grid grid-cols-1 gap-1">
              <p id={`${id}-${type}`} className="px-2 text-xs font-medium text-muted-foreground">
                {t(`page.experiences.${type}`)}
              </p>
              <ul className="grid grid-cols-1 gap-x-4 @xl:grid-cols-2">
                {rows.map((experience) => (
                  <li key={experience.id}>
                    <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-13 transition-colors duration-150 hover:bg-muted has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40 touch:min-h-11">
                      <input
                        type="checkbox"
                        checked={chosen.includes(experience.id)}
                        onChange={(event) => toggle(experience.id, event.target.checked)}
                        className="size-4 shrink-0 cursor-pointer accent-foreground outline-none"
                      />
                      <span className="min-w-0">{namesOf(experience)[locale]}</span>
                      {!experience.published && <Badge variant="muted">{tContent("publishing.draft")}</Badge>}
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </RowsField>
  );
}
