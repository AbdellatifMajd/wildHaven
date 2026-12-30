"use client";

import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { Input } from "@/components/ui/input";
import type { ContentLocale, Question } from "@/modules/shared/content.schema";
import type { TextSpec, TextValue } from "@/modules/shared/text-fields";
import { toLines } from "@/utils/text";
import { DayTexts } from "./day-texts";
import { QuestionRows } from "./question-rows";
import { measured, textA11y, TextLimit, type TextControlProps } from "./text-control";

export type TextInputProps = {
  id: string;
  spec: TextSpec;
  value: TextValue;
  onChange: (value: TextValue) => void;
  /** Language of the text (spell checker, screen readers). */
  lang: ContentLocale;
  placeholder?: string;
  error?: string;
  /** Whether a hint with the id `<id>-hint` describes the control. */
  hasHint?: boolean;
  rows?: number;
  /** `days`: how many the trip has, those without a text included. */
  days?: number;
  /** Message about one entry: "2" (a day, a line), "0.answer" (a question). */
  errorOf?: (entry: string) => string | undefined;
};

/**
 * The control of a text of any kind: line, paragraphs, list, days, editor or questions. The
 * control is `id`; a day is `<id>.<n>`, a question `<id>.<n>.question` and `<id>.<n>.answer`.
 */
export function TextInput({ value, ...props }: TextInputProps) {
  // The key: "Annuler" never brings back a text of another language.
  switch (props.spec.kind) {
    case "days":
      return <DayTexts {...props} value={value as string[]} />;
    case "faq":
      return <QuestionRows key={props.id} {...props} value={value as Question[]} />;
    case "rich":
      return <RichText key={props.id} {...props} value={value as string} />;
    default:
      return <PlainText {...props} value={value as string} />;
  }
}

export type TextFieldProps = Omit<TextInputProps, "hasHint"> & {
  label: string;
  hint?: string;
  required?: boolean;
};

/** A text of any kind with its label, its hint, its error and, near the limit, its counter. */
export function TextField({ label, hint, required, ...props }: TextFieldProps) {
  const { t } = useTranslation("content");
  const hints = [props.spec.kind === "list" && t("text.onePerLine"), hint].filter(Boolean).join(" ");

  return (
    <FormField id={props.id} label={label} labelFor={labelledControl(props)} required={required} hint={hints} error={props.error}>
      <TextInput {...props} hasHint={hints !== ""} />
    </FormField>
  );
}

/** What the label focuses; null when it names several controls, or the editor (`aria-labelledby`). */
function labelledControl({ id, spec, value, days = 1 }: Pick<TextInputProps, "id" | "spec" | "value" | "days">) {
  if (spec.kind === "faq" || spec.kind === "rich") return null;
  if (spec.kind !== "days") return id;
  return Math.max(days, value.length) > 1 ? null : `${id}.0`;
}

function PlainText({ id, spec, value, onChange, lang, placeholder, error, hasHint, rows, errorOf }: TextControlProps<string>) {
  const { t } = useTranslation("content");
  const state = { id, ...measured(spec, value), max: spec.max, error, hasHint };
  const control = { ...textA11y(state), lang, spellCheck: true, placeholder, value };
  const lineErrors = spec.kind === "list" && errorOf ? toLines(value).map((_, index) => errorOf(String(index))) : [];

  return (
    <div className="grid grid-cols-1 gap-1.5">
      {spec.kind === "line" ? (
        <Input {...control} autoComplete="off" onChange={(event) => onChange(event.target.value)} />
      ) : (
        <GrowingTextarea {...control} minRows={rows} onChange={(event) => onChange(event.target.value)} />
      )}
      {lineErrors.map(
        (message, index) =>
          message && (
            <p key={index} className="text-xs font-medium text-destructive">
              {t("text.lineError", { number: index + 1, message })}
            </p>
          ),
      )}
      <TextLimit {...state} />
    </div>
  );
}

function RichText({ id, spec, value, onChange, lang, placeholder, error, hasHint }: TextControlProps<string>) {
  const state = { id, text: value, max: spec.max, error, hasHint };
  const a11y = textA11y(state);
  return (
    <div className="grid grid-cols-1 gap-1.5">
      <RichTextEditor
        id={id}
        value={value}
        onChange={onChange}
        lang={lang}
        placeholder={placeholder}
        invalid={a11y["aria-invalid"]}
        describedBy={a11y["aria-describedby"]}
      />
      <TextLimit {...state} />
    </div>
  );
}
