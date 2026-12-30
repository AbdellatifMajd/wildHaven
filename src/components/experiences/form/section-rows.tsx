"use client";

import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { Input } from "@/components/ui/input";
import { fromSections, toSections, type DetailSection } from "@/modules/experiences/details";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { RowList } from "./row-list";
import { useRows } from "./use-rows";

type SectionRowsProps = { id: string; value: string; onChange: (details: string) => void; lang: ContentLocale };

/** Far beyond what the other sections of a trip need; the length of the whole text is checked apart. */
const MAX_SECTIONS = 20;

const isBlank = ({ title, text }: DetailSection) => !title.trim() && !text.trim();

/** What the site does of a section that is not finished; otherwise, how its text is shown. */
function hintOf({ title, text }: DetailSection) {
  if (title.trim() && !text.trim()) return "noText";
  return text.trim() && !title.trim() ? "noTitle" : "textHint";
}

/** The other sections of a page ("Équipement", "Sécurité"…): a title and a text each. */
export function SectionRows({ id, value, onChange, lang }: SectionRowsProps) {
  const { t } = useTranslation("experiences");
  const [rows, setRows] = useRows(value, toSections, fromSections);

  return (
    <RowList
      id={id}
      rows={rows}
      onChange={(next) => onChange(setRows(next))}
      newRow={() => ({ title: "", text: "" })}
      isBlank={isBlank}
      max={MAX_SECTIONS}
      nameOf={(number) => t("form.sections.number", { number })}
      addLabel={t("form.sections.add")}
      isOrdered
      rowClassName="rounded-md border p-3"
    >
      {({ title, text }, index, change) => (
        <div className="grid gap-3">
          <FormField id={`${id}.${index}`} label={t("form.sections.title")}>
            <Input
              id={`${id}.${index}`}
              value={title}
              lang={lang}
              spellCheck
              autoComplete="off"
              placeholder={t("form.sections.titlePlaceholder")}
              onChange={(event) => change({ title: event.target.value })}
            />
          </FormField>
          <FormField id={`${id}.${index}.text`} label={t("form.sections.text")} hint={t(`form.sections.${hintOf({ title, text })}`)}>
            <GrowingTextarea
              id={`${id}.${index}.text`}
              aria-describedby={`${id}.${index}.text-hint`}
              value={text}
              lang={lang}
              spellCheck
              minRows={2}
              onChange={(event) => change({ text: event.target.value })}
            />
          </FormField>
        </div>
      )}
    </RowList>
  );
}
