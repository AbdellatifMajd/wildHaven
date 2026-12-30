"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { Minus, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { experienceTypes } from "@/modules/experiences/experience.schema";
import { fieldA11y } from "@/utils/validation";
import { addressChange } from "./address";
import { listInWords } from "./list-in-words";
import { movedDays, withDays, withType, type ExperienceForm } from "./model";
import { RadioOptions } from "@/components/shared/radio-options";
import type { ExperienceFormApi } from "./use-experience-form";

const MIN_TREK_DAYS = 2;
const MAX_DAYS = 60;

type Length = Pick<ExperienceForm, "type" | "days" | "texts" | "map">;
/** What the last change of length moved, and the form it started from. */
type Shortening = { before: ExperienceForm; after: Pick<Length, "texts" | "map">; days: number[] };

/** What is offered and, for a trek, its number of days. A shorter trip loses nothing, and says where the texts went. */
export function TypeAndDays({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const { form, saved, errors, fieldId, update } = api;
  const [last, setLast] = useState<Shortening | null>(null);

  // As long as nothing else is written, "+" after "−" gives every day its own text back.
  const shortening = last && last.after.texts === form.texts && last.after.map === form.map ? last : null;
  const base = shortening?.before ?? form;

  const change = (next: Omit<Length, "type"> & Partial<Length>, path: string) => {
    const days = movedDays(base, next.days);
    setLast(days.length > 0 ? { before: base, after: next, days } : null);
    update(() => next, path);
  };
  const setDays = (days: number) => change(withDays(base, days), "days");

  /** The button goes away once it is used: the number of days takes the focus. */
  const undo = ({ before: { type, days, texts, map } }: Shortening) => {
    flushSync(() => {
      setLast(null);
      update(() => ({ type, days, texts, map }), "days");
    });
    document.getElementById(fieldId("days"))?.focus({ preventScroll: true });
  };

  const address = form.type !== saved?.type ? addressChange(form, saved) : null;

  return (
    <>
      <div>
        <RadioOptions
          id={fieldId("type")}
          label={t("form.type.label")}
          options={experienceTypes.map((type) => ({ value: type, label: t(`form.type.${type}`) }))}
          value={form.type}
          onChange={(type) => change(withType(base, type), "type")}
          error={errors.type}
          areCards
        />
        <div role="status" className="text-13 break-words text-foreground-secondary">
          {address && <p className="mt-3">{t("form.address.willChange", address)}</p>}
        </div>
        {form.type === "EXCURSION" && <MovedDays shortening={shortening} to={1} onUndo={undo} />}
      </div>

      {form.type === "TOUR" && (
        <FormField id={fieldId("days")} label={t("form.days.label")} labelFor={null} error={errors.days}>
          <div
            role="group"
            tabIndex={-1}
            aria-labelledby={`${fieldId("days")}-label`}
            {...fieldA11y(fieldId("days"), { error: errors.days })}
            className="flex items-center gap-1 outline-none"
          >
            <Button type="button" variant="outline" size="icon" aria-label={t("form.days.less")} disabled={form.days <= MIN_TREK_DAYS} onClick={() => setDays(form.days - 1)}>
              <Minus aria-hidden="true" />
            </Button>
            <output aria-live="polite" className="min-w-20 text-center text-sm font-semibold tabular-nums">
              {t("form.days.value", { count: form.days })}
            </output>
            <Button type="button" variant="outline" size="icon" aria-label={t("form.days.more")} disabled={form.days >= MAX_DAYS} onClick={() => setDays(form.days + 1)}>
              <Plus aria-hidden="true" />
            </Button>
          </div>
          <MovedDays shortening={shortening} to={form.days} onUndo={undo} />
        </FormField>
      )}
    </>
  );
}

function MovedDays({ shortening, to, onUndo }: { shortening: Shortening | null; to: number; onUndo: (shortening: Shortening) => void }) {
  const { t, i18n } = useTranslation("experiences");
  const days = shortening?.days ?? [];
  const values = { count: days.length, days: listInWords(days, i18n.language), to };
  return (
    <div role="status" className="text-13 text-foreground-secondary">
      {shortening && (
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
          {t(to === 1 ? "form.days.movedToOne" : "form.days.moved", values)}
          <Button type="button" variant="outline" size="sm" onClick={() => onUndo(shortening)}>
            {t("form.rows.undo")}
          </Button>
        </p>
      )}
    </div>
  );
}
