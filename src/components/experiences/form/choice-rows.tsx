"use client";

import { useTranslation } from "react-i18next";
import { EntryField, textA11y } from "@/components/content/text-control";
import { Input } from "@/components/ui/input";
import { EXPERIENCE_TEXTS } from "@/modules/experiences/experience.texts";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { fromChoices, isBlankChoice, MAX_CHOICES, NEW_CHOICE, toChoices, type Choice } from "./choices";
import { RowList } from "./row-list";
import type { ExperienceFormApi } from "./use-experience-form";
import { useRows } from "./use-rows";

const read = (text: string) => toChoices(JSON.parse(text) as Choice);
const write = (rows: Choice[]) => JSON.stringify(fromChoices(rows));

/** The options to choose from when booking. A row is the same option in the three languages. */
export function ChoiceRows({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const { form, errors, fieldId, update, locale } = api;
  const path = `texts.${locale}.formulas`;
  const id = fieldId(path);
  const [en, fr, es] = CONTENT_LOCALES.map((language) => form.texts[language].formulas);
  const [rows, setRows] = useRows(JSON.stringify({ en, fr, es } satisfies Choice), read, write);

  const change = (next: Choice[]) => {
    const formulas = JSON.parse(setRows(next)) as Choice;
    update(
      ({ texts }) => ({
        texts: {
          en: { ...texts.en, formulas: formulas.en },
          fr: { ...texts.fr, formulas: formulas.fr },
          es: { ...texts.es, formulas: formulas.es },
        },
      }),
      path,
    );
  };

  return (
    <RowList
      id={id}
      rows={rows}
      onChange={change}
      newRow={() => NEW_CHOICE}
      isBlank={isBlankChoice}
      max={MAX_CHOICES}
      nameOf={(number) => t("form.choices.number", { number })}
      addLabel={t("form.choices.add")}
      isOrdered
    >
      {(choice, index, changeRow) => {
        // Empty rows are not stored: the API does not count them.
        const place = rows.slice(0, index).filter((row) => !isBlankChoice(row)).length;
        const control = { id: `${id}.${index}`, text: choice[locale], max: EXPERIENCE_TEXTS.formulas.max, error: errors[`${path}.${place}`] };
        const other = CONTENT_LOCALES.map((language) => choice[language].trim()).find(Boolean);
        return (
          <EntryField {...control}>
            <Input
              {...textA11y(control)}
              aria-label={t("form.choices.number", { number: index + 1 })}
              value={choice[locale]}
              lang={locale}
              spellCheck
              autoComplete="off"
              placeholder={other ?? t("form.choices.placeholder")}
              onChange={(event) => changeRow({ [locale]: event.target.value })}
            />
          </EntryField>
        );
      }}
    </RowList>
  );
}
