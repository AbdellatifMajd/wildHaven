"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { useGetBlogsQuery } from "@/store/api/blogs-api";
import { normalizeSearch } from "@/utils/text";
import { GUIDE } from "./guide-model";

type Idea = Record<ContentLocale, string>;

/** Questions that travellers really ask: titles to start from. The answer is the owner's to write. */
const IDEAS: readonly Idea[] = [
  {
    en: "How to prepare for a Mount Toubkal trek?",
    fr: "Comment se préparer à un trek au mont Toubkal ?",
    es: "¿Cómo prepararse para un trekking al monte Toubkal?",
  },
  {
    en: "What is the difference between Imlil and Ouirgane?",
    fr: "Quelle est la différence entre Imlil et Ouirgane ?",
    es: "¿Qué diferencia hay entre Imlil y Ouirgane?",
  },
  {
    en: "Which Atlas Mountains hike is suitable for beginners?",
    fr: "Quelle randonnée dans l'Atlas convient aux débutants ?",
    es: "¿Qué ruta de senderismo por el Atlas es adecuada para principiantes?",
  },
  {
    en: "Which hike to choose from Marrakech?",
    fr: "Quelle randonnée choisir depuis Marrakech ?",
    es: "¿Qué ruta de senderismo elegir desde Marrakech?",
  },
  {
    en: "How to prepare for an excursion in the High Atlas?",
    fr: "Comment préparer une excursion dans le Haut Atlas ?",
    es: "¿Cómo preparar una excursión al Alto Atlas?",
  },
];

/** "Idées de guides", under the title of a new guide. A question that a guide already answers is not offered again. */
export function GuideIdeas({ locale, onChoose }: { locale: ContentLocale; onChoose: (titles: Idea) => void }) {
  const { t } = useTranslation("blogs");
  const { data: guides = [] } = useGetBlogsQuery();
  const used = guides.map((guide) => normalizeSearch(GUIDE.nameOf(guide)));
  const ideas = IDEAS.filter((idea) => !Object.values(idea).some((title) => used.includes(normalizeSearch(title))));
  if (ideas.length === 0) return null;

  return (
    <div role="group" aria-label={t("ideas.title")} className="grid grid-cols-1 gap-2 rounded-md border bg-muted p-3">
      <p className="text-13">
        <span className="font-medium">{t("ideas.title")}</span> <span className="text-foreground-secondary">{t("ideas.hint")}</span>
      </p>
      <ul className="flex flex-wrap gap-2" lang={locale}>
        {ideas.map((idea) => (
          <li key={idea.en} className="max-w-full">
            <Button type="button" variant="outline" size="sm" className="h-auto min-h-8 max-w-full py-1.5 text-left whitespace-normal" onClick={() => onChoose(idea)}>
              {idea[locale]}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
