"use client";

import { useTranslation } from "react-i18next";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { EntryField, groupA11y, textA11y, type TextControlProps } from "./text-control";

/** The days before the one that is written keep their place, even without a text. */
const withDay = (days: readonly string[], index: number, text: string) =>
  Array.from({ length: Math.max(days.length, index + 1) }, (_, day) => (day === index ? text : (days[day] ?? "")));

/** One text per day, titled. A trip of one day has a single one, named by the label of the field. */
export function DayTexts({ id, spec, value, onChange, lang, placeholder, error, hasHint, rows, days = 1, errorOf }: TextControlProps<string[]>) {
  const { t } = useTranslation("content");
  const count = Math.max(days, value.length, 1);

  return (
    <div {...groupA11y({ id, error, hasHint })} className="grid grid-cols-1 gap-4 outline-none">
      {Array.from({ length: count }, (_, index) => {
        const state = { id: `${id}.${index}`, text: value[index] ?? "", max: spec.max, error: errorOf?.(String(index)) };
        return (
          <EntryField key={index} {...state} label={count > 1 ? t("text.day", { number: index + 1 }) : undefined}>
            <GrowingTextarea
              {...textA11y(state)}
              aria-labelledby={count > 1 ? `${id}-label ${state.id}-label` : `${id}-label`}
              lang={lang}
              spellCheck
              placeholder={placeholder}
              minRows={rows}
              value={state.text}
              onChange={(event) => onChange(withDay(value, index, event.target.value))}
            />
          </EntryField>
        );
      })}
    </div>
  );
}
