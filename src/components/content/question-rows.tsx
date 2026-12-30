"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { ArrowDown, ArrowUp, Info, Plus, Trash2, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_QUESTIONS, type ContentLocale, type Question } from "@/modules/shared/content.schema";
import { EntryField, groupA11y, textA11y, type TextControlProps } from "./text-control";

/** Longest question that the API accepts; `spec.max` is the longest answer. */
export const QUESTION_MAX = 191;

/** Questions of travellers with their answers: add, delete, change the order. */
export function QuestionRows({ id, spec, value, onChange, lang, error, hasHint, errorOf }: TextControlProps<Question[]>) {
  const { t } = useTranslation("content");
  const [removed, setRemoved] = useState<{ index: number; question: Question } | null>(null);
  const [news, setNews] = useState("");

  /** Shows the new rows, then moves the focus to one of their controls: the one that was used may be gone. */
  const show = (rows: Question[], focusId: string) => {
    flushSync(() => onChange(rows));
    document.getElementById(focusId)?.focus();
  };

  const add = () => show([...value, { question: "", answer: "" }], `${id}.${value.length}.question`);

  const edit = (index: number, change: Partial<Question>) =>
    onChange(value.map((row, current) => (current === index ? { ...row, ...change } : row)));

  const move = (from: number, to: number) => {
    setNews(t("faq.moved", { number: to + 1 }));
    // The first row has no "up", the last one no "down".
    const isStillPossible = to > 0 && to < value.length - 1;
    const direction = to < from === isStillPossible ? "up" : "down";
    show(value.with(from, value[to]).with(to, value[from]), `${id}.${to}.${direction}`);
  };

  const remove = (index: number) => {
    const { question, answer } = value[index];
    const isBlank = !question.trim() && !answer.trim();
    setRemoved(isBlank ? null : { index, question: value[index] });
    show(value.toSpliced(index, 1), isBlank ? `${id}.add` : `${id}.undo`);
  };

  const undo = ({ index, question }: NonNullable<typeof removed>) => {
    setRemoved(null);
    show(value.toSpliced(index, 0, question), `${id}.${Math.min(index, value.length)}.question`);
  };

  return (
    <div {...groupA11y({ id, error, hasHint })} className="grid grid-cols-1 gap-3 outline-none">
      {value.map((row, index) => (
        <QuestionRow
          key={index}
          id={`${id}.${index}`}
          number={index + 1}
          row={row}
          answerMax={spec.max}
          lang={lang}
          errors={{ question: errorOf?.(`${index}.question`), answer: errorOf?.(`${index}.answer`) }}
          onEdit={(change) => edit(index, change)}
          onMoveUp={index > 0 ? () => move(index, index - 1) : undefined}
          onMoveDown={index < value.length - 1 ? () => move(index, index + 1) : undefined}
          onRemove={() => remove(index)}
        />
      ))}

      {removed && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-muted px-3 py-1.5">
          <p role="status" className="text-13">
            {t("faq.removed")}
          </p>
          <Button type="button" variant="outline" size="sm" id={`${id}.undo`} onClick={() => undo(removed)}>
            <Undo2 aria-hidden="true" />
            {t("faq.undo")}
          </Button>
        </div>
      )}

      {value.length < MAX_QUESTIONS ? (
        <Button type="button" variant="outline" id={`${id}.add`} className="justify-self-start" onClick={add}>
          <Plus aria-hidden="true" />
          {t("faq.add")}
        </Button>
      ) : (
        <p className="text-xs text-muted-foreground">{t("faq.full", { max: MAX_QUESTIONS })}</p>
      )}
      <p role="status" className="sr-only">
        {news}
      </p>
    </div>
  );
}

type QuestionRowProps = {
  id: string;
  number: number;
  row: Question;
  answerMax: number;
  lang: ContentLocale;
  errors: Partial<Record<keyof Question, string>>;
  onEdit: (change: Partial<Question>) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove: () => void;
};

/** What the site needs to show the question and does not have yet. */
function missingPart({ question, answer }: Question) {
  if (question.trim() && !answer.trim()) return "noAnswer";
  return answer.trim() && !question.trim() ? "noQuestion" : null;
}

function QuestionRow({ id, number, row, answerMax, lang, errors, onEdit, onMoveUp, onMoveDown, onRemove }: QuestionRowProps) {
  const { t } = useTranslation("content");
  const question = { id: `${id}.question`, text: row.question, max: QUESTION_MAX, error: errors.question };
  const answer = { id: `${id}.answer`, text: row.answer, max: answerMax, error: errors.answer };
  const missing = missingPart(row);
  const title = t("faq.number", { number });

  return (
    <div
      id={id}
      role="group"
      tabIndex={-1}
      aria-label={title}
      className="grid grid-cols-1 gap-3 rounded-md border p-3 outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/15"
    >
      <div className="flex items-center gap-1">
        <p className="mr-auto text-13 font-semibold" aria-hidden="true">
          {title}
        </p>
        {onMoveUp && (
          <Button type="button" variant="ghost" size="icon-sm" id={`${id}.up`} aria-label={t("faq.moveUp", { number })} onClick={onMoveUp}>
            <ArrowUp aria-hidden="true" />
          </Button>
        )}
        {onMoveDown && (
          <Button type="button" variant="ghost" size="icon-sm" id={`${id}.down`} aria-label={t("faq.moveDown", { number })} onClick={onMoveDown}>
            <ArrowDown aria-hidden="true" />
          </Button>
        )}
        <Button type="button" variant="ghost" size="icon-sm" aria-label={t("faq.remove", { number })} onClick={onRemove}>
          <Trash2 aria-hidden="true" />
        </Button>
      </div>

      <EntryField {...question} label={t("faq.question")}>
        <Input
          {...textA11y(question)}
          lang={lang}
          spellCheck
          autoComplete="off"
          value={row.question}
          onChange={(event) => onEdit({ question: event.target.value })}
        />
      </EntryField>
      <EntryField {...answer} label={t("faq.answer")}>
        <GrowingTextarea
          {...textA11y(answer)}
          lang={lang}
          spellCheck
          minRows={2}
          value={row.answer}
          onChange={(event) => onEdit({ answer: event.target.value })}
        />
      </EntryField>

      {missing && (
        <p className="flex items-start gap-1.5 text-xs text-foreground-secondary">
          <Info className="mt-px size-3.5 shrink-0" aria-hidden="true" />
          {t(`faq.${missing}`)}
        </p>
      )}
    </div>
  );
}
