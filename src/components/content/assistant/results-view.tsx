"use client";

import { CheckCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import type { Question } from "@/modules/shared/content.schema";
import type { Page } from "./page";
import { PhotoCard } from "./photo-card";
import { cardsOf, readyTogether, type Card } from "./proposals";
import { TextCard } from "./text-card";
import type { Assistant } from "./use-assistant";

type ResultsViewProps = {
  page: Page;
  /** Name of a field, or of a photo. */
  nameOf: (field: string) => string;
  assistant: Assistant;
  /** Called once several proposals were used in one go: their buttons are gone. */
  onManyUsed: () => void;
};

/** The proposals to read one by one, then what the assistant could not write and what the texts do not say. */
export function ResultsView({ page, nameOf, assistant, onManyUsed }: ResultsViewProps) {
  const { t } = useTranslation("assistant");
  const { proposals, unchanged, unanswered, missing } = assistant;
  const ready = readyTogether(page, proposals);
  const names = (fields: readonly string[]) => ({ fields: fields.map(nameOf).join(", ") });
  const titleOf = ({ field, proposals: [first] }: Card) => (first.isAdded ? (first.value as Question[])[0].question : nameOf(field));

  return (
    <div className="grid grid-cols-1 gap-4">
      {ready.length > 1 && (
        <Button
          type="button"
          variant="outline"
          className="h-auto min-h-8.5 justify-self-start py-1.5 text-left whitespace-normal"
          onClick={() => {
            ready.flatMap((card) => card.proposals).forEach(assistant.use);
            onManyUsed();
          }}
        >
          <CheckCheck aria-hidden="true" />
          {t("results.useReady", { count: ready.length })}
        </Button>
      )}

      {cardsOf(page, proposals).map((card) => {
        const props = { card, title: titleOf(card), page, assistant };
        return page.photos.some(({ url }) => url === card.field) ? <PhotoCard key={card.id} {...props} /> : <TextCard key={card.id} {...props} />;
      })}

      {unchanged.length > 0 && <p className="text-13 text-foreground-secondary">{t("results.unchanged", names(unchanged))}</p>}
      {unanswered.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="text-13">{t("results.unanswered", names(unanswered))}</p>
          <Button type="button" variant="outline" size="sm" onClick={assistant.askLeft}>
            {t("results.askLeft")}
          </Button>
        </div>
      )}
      {missing.length > 0 && (
        <section className="rounded-md border border-dashed border-border-strong p-4 text-13">
          <h3 className="font-semibold">{t("missing.title")}</h3>
          <p className="mt-0.5 text-foreground-secondary">{t("missing.hint")}</p>
          <ul className="mt-2 grid list-disc gap-1 pl-5">
            {missing.map((line) => (
              <li key={line} className="break-words">
                {line}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
