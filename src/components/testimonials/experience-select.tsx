"use client";

import type { ComponentProps } from "react";
import { useTranslation } from "react-i18next";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { namesOf } from "@/modules/shared/names";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import { GENERAL } from "./list-config";

type ExperienceSelectProps = Omit<ComponentProps<typeof SelectTrigger>, "value" | "onChange"> & {
  /** An experience id, GENERAL, or "" when nothing is chosen. */
  value: string;
  onChange: (value: string) => void;
  /** Offers "Wild Haven in general", for a review about no trip in particular. */
  hasGeneral?: boolean;
};

/** A trip among all those of the dashboard. The other props go to its button. */
export function ExperienceSelect({ value, onChange, hasGeneral, disabled, ...trigger }: ExperienceSelectProps) {
  const { t } = useTranslation("testimonials");
  const { t: tBookings } = useTranslation("bookings");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const { data, isLoading, error } = useGetExperiencesQuery();
  const [writing] = useWritingLocale();
  const note = isLoading ? t("ask.loading") : error ? errorMessage(error) : tc("states.noResultsTitle");

  return (
    // Without its list, the name of the trip chosen is not known yet.
    <Select value={data || value === GENERAL ? value : ""} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger {...trigger}>
        <SelectValue placeholder={isLoading ? t("ask.loading") : t("ask.chooseExperience")} />
      </SelectTrigger>
      <SelectContent>
        {hasGeneral && <SelectItem value={GENERAL}>{t("general")}</SelectItem>}
        {!data?.length && (
          <p role="status" className="px-2 py-1.5 text-13 text-muted-foreground">
            {note}
          </p>
        )}
        {data?.map((trip) => {
          const title = namesOf(trip)[writing];
          return (
            <SelectItem key={trip.id} value={trip.id}>
              {trip.published ? title : tBookings("add.draft", { title })}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
}
