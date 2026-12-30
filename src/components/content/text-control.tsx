"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { CharacterCounter } from "@/components/shared/form-field";
import { Label } from "@/components/ui/label";
import type { TextSpec, TextValue } from "@/modules/shared/text-fields";
import { toLines } from "@/utils/text";
import type { TextInputProps } from "./text-field";

/** The props of `TextInput` once the kind of the text is known. */
export type TextControlProps<V extends TextValue> = Omit<TextInputProps, "value"> & { value: V };

/** The length that the API counts. */
const lengthOf = (text: string) => text.trim().length;

type ControlState = {
  id: string;
  text: string;
  max: number;
  /** Number of the line that `text` is, in a list whose limit is for each line. */
  line?: number;
  error?: string;
  hasHint?: boolean;
};

/** What the limit of a text applies to: all of it, or the longest line of a list limited line by line. */
export function measured({ perLine }: TextSpec, text: string): Pick<ControlState, "text" | "line"> {
  if (!perLine) return { text };
  const lines = toLines(text);
  const longest = lines.reduce((found, line, index) => (line.length > lines[found].length ? index : found), 0);
  return { text: lines[longest] ?? "", line: longest + 1 };
}

/** Links a control to its hint, its error and what is said about its length. */
export function textA11y({ id, text, max, error, hasHint }: ControlState) {
  const isTooLong = lengthOf(text) > max;
  const describedBy = [hasHint && `${id}-hint`, error && `${id}-error`, isTooLong && !error && `${id}-limit`].filter(Boolean);
  return {
    id,
    "aria-invalid": !!error || isTooLong || undefined,
    "aria-describedby": describedBy.join(" ") || undefined,
  } as const;
}

/** Links a group of controls to the label, the hint and the error of its field. */
export function groupA11y({ id, error, hasHint }: Pick<ControlState, "id" | "error" | "hasHint">) {
  return {
    id,
    role: "group",
    tabIndex: -1,
    "aria-labelledby": `${id}-label`,
    "aria-describedby": [hasHint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined,
  } as const;
}

/** Share of the limit from which the room left is worth showing. */
const NEAR_LIMIT = 0.85;

/** Room left near the limit. Beyond it, the text is kept as it is and this says that it is too long. */
export function TextLimit({ id, text, max, line, error }: ControlState) {
  const { t } = useTranslation("content");
  const length = lengthOf(text);
  const tooLong = t("text.tooLong", { max });
  if (length < max * NEAR_LIMIT) return null;
  return (
    <div className="flex items-start gap-3">
      {length > max && !error && (
        <p id={`${id}-limit`} role="alert" className="text-xs font-medium text-destructive">
          {line ? t("text.lineError", { number: line, message: tooLong }) : tooLong}
        </p>
      )}
      <span className="ml-auto flex shrink-0">
        <CharacterCounter count={length} max={max} />
      </span>
    </div>
  );
}

type EntryFieldProps = Omit<ControlState, "hasHint"> & {
  /** Nothing: the label of the field is enough. */
  label?: string;
  children: ReactNode;
};

/** One of the texts of a field made of several: a day, a question, an answer. */
export function EntryField({ id, label, children, ...state }: EntryFieldProps) {
  return (
    <div className="grid grid-cols-1 gap-1.5">
      {label && (
        <Label htmlFor={id} id={`${id}-label`} className="text-xs leading-4 text-foreground-secondary">
          {label}
        </Label>
      )}
      {children}
      {state.error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {state.error}
        </p>
      )}
      <TextLimit id={id} {...state} />
    </div>
  );
}
