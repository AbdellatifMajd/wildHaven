"use client";

import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import { PROFILE_KEYS } from "@/modules/settings/settings.schema";
import { LineField } from "@/components/shared/line-field";
import { fieldId, type SettingsFormApi } from "./use-settings-form";

export function ProfilesSection({ api: { form, opened, errors, change } }: { api: SettingsFormApi }) {
  const { t } = useTranslation("settings");
  return (
    <FoldedSection title={t("profiles.title")} hint={t("profiles.description")} count={PROFILE_KEYS.filter((key) => opened.profiles[key]).length}>
      {PROFILE_KEYS.map((key) => (
        <LineField
          key={key}
          id={fieldId(`profiles.${key}`)}
          label={t(`profiles.${key}`)}
          type="url"
          inputMode="url"
          placeholder="https://"
          maxLength={500}
          spellCheck={false}
          value={form.profiles[key]}
          error={errors[`profiles.${key}`]}
          onChange={(address) => change({ profiles: { ...form.profiles, [key]: address } }, `profiles.${key}`)}
        />
      ))}
    </FoldedSection>
  );
}
