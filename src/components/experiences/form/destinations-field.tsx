"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { localizeName } from "@/components/site/place";
import { Badge } from "@/components/ui/badge";
import { RowsField } from "./rows-field";
import type { ExperienceFormApi } from "./use-experience-form";
import { useDestinations } from "./use-destinations";

/** The places where the experience goes, among the pages of destinations that exist. */
export function DestinationsField({ api: { form, saved, errors, locale, fieldId, set } }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const destinations = useDestinations(saved);

  const toggle = (id: string, isChosen: boolean) =>
    set("destinationIds", isChosen ? [...form.destinationIds, id] : form.destinationIds.filter((other) => other !== id));

  if (destinations.length === 0) {
    return (
      <p id={fieldId("destinationIds")} tabIndex={-1} className="text-13 text-foreground-secondary outline-none">
        {t("form.destinations.none")}{" "}
        <Link
          href="/admin/destinations"
          className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          {t("form.destinations.create")}
        </Link>
      </p>
    );
  }

  return (
    <RowsField id={fieldId("destinationIds")} label={t("form.labels.destinations")} error={errors.destinationIds}>
      <ul className="grid grid-cols-1 gap-x-4 @md:grid-cols-2">
        {destinations.map((destination) => (
          <li key={destination.id}>
            <label className="flex min-h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-13 transition-colors duration-150 hover:bg-muted has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40 touch:min-h-11">
              <input
                type="checkbox"
                checked={form.destinationIds.includes(destination.id)}
                onChange={(event) => toggle(destination.id, event.target.checked)}
                className="size-4 shrink-0 cursor-pointer accent-foreground outline-none"
              />
              <span className="min-w-0">{localizeName(destination, locale).name}</span>
              {!destination.published && <Badge variant="muted">{t("status.draft")}</Badge>}
            </label>
          </li>
        ))}
      </ul>
    </RowsField>
  );
}
