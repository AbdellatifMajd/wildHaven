"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "react-i18next";
import type { PageFormApi } from "@/components/destinations/page-form/use-page-form";
import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { usePermissions } from "@/hooks/use-permissions";
import { useGetTeamQuery } from "@/store/api/team-api";
import type { BlogDTO, TeamMemberDTO } from "@/types/entities";
import { fieldA11y } from "@/utils/validation";
import { ChoiceField } from "./choice-field";
import type { GuideForm } from "./guide-model";

/** "2026-12-30", where the person is. */
function localDay() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

/** Whether the site may name a person: those who agreed and are online. */
export const isNamed = ({ published, hasConsent }: TeamMemberDTO) => published && hasConsent;

/** Who wrote the guide and who checked it: people of the team, never the account that created it. */
export function GuidePeople({ api }: { api: PageFormApi<GuideForm, BlogDTO> }) {
  const { t } = useTranslation("blogs");
  const { can } = usePermissions();
  const { data: team } = useGetTeamQuery();
  const { form, errors, fieldId, set, update } = api;
  const [today] = useState(localDay);
  const dateId = fieldId("reviewedAt");

  if (team?.length === 0) {
    const canAdd = can("team.manage");
    return (
      <p id={fieldId("writerId")} tabIndex={-1} className="text-13 text-foreground-secondary outline-none">
        {canAdd ? t("people.empty") : t("people.emptyForEditor")}{" "}
        {canAdd && (
          <Link
            href="/admin/team/new"
            className="rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            {t("people.add")}
          </Link>
        )}
      </p>
    );
  }

  const hintFor = (id: string | null) => {
    const person = team?.find((member) => member.id === id);
    return person && !isNamed(person) ? t("people.hidden", { name: person.name }) : undefined;
  };

  return (
    <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
      <ChoiceField
        id={fieldId("writerId")}
        label={t("people.writer")}
        hint={hintFor(form.writerId)}
        error={errors.writerId}
        options={team}
        none={t("people.nobody")}
        value={form.writerId}
        onChange={(writerId) => set("writerId", writerId)}
      />
      <ChoiceField
        id={fieldId("reviewerId")}
        label={t("people.reviewer")}
        hint={hintFor(form.reviewerId)}
        error={errors.reviewerId}
        options={team}
        none={t("people.nobody")}
        value={form.reviewerId}
        // Another person, another check.
        onChange={(reviewerId) => update(() => ({ reviewerId, reviewedAt: reviewerId ? today : "" }), "reviewerId")}
      />
      {form.reviewerId && (
        <FormField id={dateId} label={t("people.reviewedAt")} error={errors.reviewedAt} className="sm:col-start-2">
          <Input
            {...fieldA11y(dateId, { error: errors.reviewedAt })}
            type="date"
            max={today}
            value={form.reviewedAt}
            onChange={(event) => set("reviewedAt", event.target.value)}
          />
        </FormField>
      )}
    </div>
  );
}
