"use client";

import { flushSync } from "react-dom";
import { useTranslation } from "react-i18next";
import { getDictionary } from "@/components/site/i18n";
import { Button } from "@/components/ui/button";
import type { ExperienceTextField } from "@/modules/experiences/experience.texts";
import { savedPath, wasOnline } from "./address";
import { ExperienceAssistant } from "./experience-assistant";
import { ExperienceText } from "./experience-text";
import { LevelField } from "./level-field";
import { baseTitle } from "./model";
import { OptionalFields } from "./optional-fields";
import { PhotosField } from "./photos-field";
import { TypeAndDays } from "./type-and-days";
import type { ExperienceFormApi } from "./use-experience-form";

/** Texts that can be written better. The places, the options and the questions are facts, or have their own help. */
const IMPROVED_FIELDS: readonly ExperienceTextField[] = [
  "title",
  "description",
  "highlights",
  "itinerary",
  "included",
  "notIncluded",
  "extras",
  "guideTip",
  "details",
];

/** First step: what a visitor needs to know, then what makes the page richer, folded. */
export function EssentialsStep({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const kind = api.form.type === "TOUR" ? "trek" : "excursion";
  const usual = getDictionary(api.locale).notIncluded[kind].split("\n").join(", ");

  return (
    <div className="grid max-w-3xl grid-cols-1 gap-6">
      <NameField api={api} />
      <TypeAndDays api={api} />
      <div className="grid grid-cols-1 gap-3">
        <ExperienceText api={api} field="description" hint={t("form.hints.description")} rows={5} />
        <div className="justify-self-start">
          <ExperienceAssistant api={api} fields={IMPROVED_FIELDS} />
        </div>
      </div>
      <PhotosField api={api} />
      <LevelField api={api} />
      <ExperienceText api={api} field="included" rows={4} />
      <ExperienceText api={api} field="notIncluded" hint={t("form.hints.notIncluded", { usual })} rows={3} />
      <OptionalFields api={api} />
    </div>
  );
}

/** The name. The English one can be the same as the French one: it is taken with one click, never by itself. */
function NameField({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const { form, opened, saved, locale, fieldId, setText } = api;
  const { title } = form.texts[locale];
  const other = title.trim() ? "" : baseTitle(form.texts);
  const isRenamed = wasOnline(saved) && form.texts.en.title !== opened.texts.en.title;

  /** The button goes away once it is used: the name takes the focus. */
  const reuse = () => {
    flushSync(() => setText(locale, "title", other));
    document.getElementById(fieldId(`texts.${locale}.title`))?.focus();
  };

  return (
    <div className="grid gap-2">
      <ExperienceText
        api={api}
        field="title"
        required
        placeholder={t("form.name.placeholder")}
        hint={saved && isRenamed ? t("form.name.sameAddress", { path: savedPath(saved) }) : undefined}
      />
      {other && (
        <Button type="button" variant="outline" size="sm" className="h-auto max-w-full justify-self-start py-1 text-left whitespace-normal" onClick={reuse}>
          {t("form.name.reuse", { name: other })}
        </Button>
      )}
    </div>
  );
}
