"use client";

import { useTranslation } from "react-i18next";
import { TextLimit } from "@/components/content/text-control";
import { FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { Input } from "@/components/ui/input";
import { EXPERIENCE_TEXTS } from "@/modules/experiences/experience.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { fieldA11y } from "@/utils/validation";
import { RowList } from "../form/row-list";
import { RowsField } from "../form/rows-field";
import { useRows } from "../form/use-rows";
import { fromMoments, isBlankMoment, isTitleShown, NEW_MOMENT, toMoments } from "./moments";

/** Far beyond what a day holds; the length of the whole programme is checked apart. */
const MAX_MOMENTS = 30;

type MomentsFieldProps = {
  id: string;
  /** The programme of the day. */
  value: string;
  onChange: (programme: string) => void;
  lang: ContentLocale;
  error?: string;
};

/** The programme of a one-day trip: its moments, a title and a text each. */
export function MomentsField({ id, value, onChange, lang, error }: MomentsFieldProps) {
  const { t } = useTranslation("route");
  const [rows, setRows] = useRows(value, toMoments, (moments) => fromMoments(moments, lang));

  return (
    <RowsField id={id} label={t("moments.label")} hint={t("moments.hint")} error={error}>
      <div className="grid grid-cols-1 gap-1.5">
        <RowList
          id={id}
          rows={rows}
          onChange={(moments) => onChange(setRows(moments))}
          newRow={() => NEW_MOMENT}
          isBlank={isBlankMoment}
          max={MAX_MOMENTS}
          nameOf={(number) => t("moments.number", { number })}
          addLabel={t("moments.add")}
          isOrdered
          rowClassName="rounded-md border p-3"
        >
          {(moment, index, change) => {
            const isTold = isTitleShown(moment, lang);
            return (
              <div className="grid gap-3">
                <FormField id={`${id}.${index}`} label={t("moments.title")} hint={isTold ? undefined : t("moments.titleHidden")}>
                  <Input
                    {...fieldA11y(`${id}.${index}`, { hint: !isTold })}
                    value={moment.title}
                    lang={lang}
                    spellCheck
                    autoComplete="off"
                    onChange={(event) => change({ title: event.target.value })}
                  />
                </FormField>
                <FormField id={`${id}.${index}.text`} label={t("moments.text")}>
                  <GrowingTextarea
                    id={`${id}.${index}.text`}
                    value={moment.text}
                    lang={lang}
                    spellCheck
                    minRows={2}
                    // A line of the programme is a moment: a new line would make another one.
                    onChange={(event) => change({ text: event.target.value.replace(/\n+/g, " ") })}
                  />
                </FormField>
              </div>
            );
          }}
        </RowList>
        <TextLimit id={id} text={value} max={EXPERIENCE_TEXTS.itinerary.max} error={error} />
      </div>
    </RowsField>
  );
}
