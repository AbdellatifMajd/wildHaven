"use client";

import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import type { LegalNotice } from "@/modules/settings/settings.schema";
import { LineField } from "@/components/shared/line-field";
import { fieldId, type SettingsFormApi } from "./use-settings-form";

/** The lines of the page "Confidentialité", with their limits in the database. */
const LINES = { name: 191, address: 300, cndp: 60, hosting: 191 } as const satisfies Record<keyof LegalNotice, number>;
const KEYS = Object.keys(LINES) as (keyof LegalNotice)[];

export function LegalSection({ api: { form, opened, errors, change } }: { api: SettingsFormApi }) {
  const { t } = useTranslation("settings");
  return (
    <FoldedSection title={t("legal.title")} hint={t("legal.description")} count={KEYS.filter((key) => opened.legal[key]).length}>
      {KEYS.map((key) => (
        <LineField
          key={key}
          id={fieldId(`legal.${key}`)}
          label={t(`legal.${key}`)}
          hint={t(`legal.${key}Hint`)}
          maxLength={LINES[key]}
          value={form.legal[key]}
          error={errors[`legal.${key}`]}
          onChange={(text) => change({ legal: { ...form.legal, [key]: text } }, `legal.${key}`)}
        />
      ))}
    </FoldedSection>
  );
}
