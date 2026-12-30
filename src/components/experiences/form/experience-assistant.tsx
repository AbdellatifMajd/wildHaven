"use client";

import { useTranslation } from "react-i18next";
import { AssistantPanel, type AssistantPanelProps } from "@/components/content/assistant/assistant-panel";
import { EXPERIENCE_TEXTS, type ExperienceTextField } from "@/modules/experiences/experience.texts";
import { assistantFacts } from "./assistant-facts";
import { useDestinations } from "./use-destinations";
import type { ExperienceFormApi } from "./use-experience-form";

type ExperienceAssistantProps = Pick<AssistantPanelProps<ExperienceTextField>, "fields" | "task" | "target" | "label"> & { api: ExperienceFormApi };

/** The writing assistant, with what the form knows and where its suggestions go once they are accepted. */
export function ExperienceAssistant({ api, ...props }: ExperienceAssistantProps) {
  const { t } = useTranslation("experiences");
  const { form, saved, locale, setText, update } = api;
  const chosen = useDestinations(saved).filter(({ id }) => form.destinationIds.includes(id));

  return (
    <AssistantPanel
      {...props}
      kind="experience"
      specs={EXPERIENCE_TEXTS}
      labelOf={(field) => t(`form.fields.${field}`)}
      texts={form.texts}
      locale={locale}
      facts={assistantFacts(form, chosen.map(({ name }) => name))}
      photos={form.gallery.flatMap((item) => (item.kind === "existing" ? [{ id: item.id, url: item.url, alts: form.alts[item.id] }] : []))}
      onAccept={setText}
      onAcceptAlt={(photo, language, text) => update(({ alts }) => ({ alts: { ...alts, [photo]: { ...alts[photo], [language]: text } } }))}
    />
  );
}
