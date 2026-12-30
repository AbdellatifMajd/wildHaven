"use client";

import { useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Columns2, PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { TextInput } from "@/components/content/text-field";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { readable } from "@/modules/assistant/readable";
import { MAX_QUESTIONS, type Question } from "@/modules/shared/content.schema";
import { isWritten, type TextSpec, type TextValue } from "@/modules/shared/text-fields";
import { CardFrame, type CardProps } from "./card-frame";
import { Comparison } from "./comparison";
import { sourceOf } from "./orders";
import { passageOf } from "./passages";
import { currentOf, kindOf } from "./proposals";

/** A text of the page next to the one that is proposed, or a new question; the owner can correct it. */
export function TextCard(props: CardProps) {
  const { t } = useTranslation("assistant");
  const [isEditing, setIsEditing] = useState(false);
  const editor = useRef<HTMLDivElement>(null);
  const { card, page, assistant } = props;
  const [proposal] = card.proposals;
  const { field, locale, value, isAdded } = proposal;
  const questions = page.texts[locale].faq as Question[] | undefined;
  const isFull = isAdded && (questions ?? []).filter((row) => isWritten([row])).length >= MAX_QUESTIONS;
  const Icon = isEditing ? Columns2 : PenLine;

  const toggle = () => {
    flushSync(() => setIsEditing(!isEditing));
    editor.current?.querySelector<HTMLElement>("input, textarea")?.focus();
  };

  return (
    <CardFrame
      {...props}
      useLabel={t(isAdded ? "use.question" : "use.text")}
      doubtHint={t("doubts.text")}
      blocked={isFull ? t("use.full", { max: MAX_QUESTIONS }) : undefined}
      actions={
        <Button type="button" variant="outline" size="sm" onClick={toggle}>
          <Icon aria-hidden="true" />
          {t(isEditing ? (isAdded ? "card.read" : "card.compare") : "card.edit")}
        </Button>
      }
    >
      {isEditing ? (
        <div ref={editor} className="grid grid-cols-1 gap-3">
          <Editor title={props.title} spec={page.specs[field]} lang={locale} value={value} onChange={(text) => assistant.edit(proposal.id, text)} />
        </div>
      ) : isAdded ? (
        <p lang={locale} className="text-sm leading-relaxed whitespace-pre-wrap">
          {(value as Question[])[0].answer}
        </p>
      ) : (
        <Versions {...props} />
      )}
    </CardFrame>
  );
}

/** A translation that fills an empty text is read next to its source; any other proposal next to the text that it replaces. */
function Versions({ card, page, assistant }: CardProps) {
  const { t } = useTranslation("assistant");
  const { t: content } = useTranslation("content");
  const [{ field, locale, value }] = card.proposals;
  const { task } = assistant.order;
  const kind = kindOf(page, field);
  const current = currentOf(page, { field, locale });
  const source = sourceOf(page, { task, target: locale });
  const hasSource = task === "translate" && !isWritten(current);
  const former = hasSource ? page.texts[source][field] : current;
  const links = kind === "rich" ? newLinks(value as string, (former ?? "") as string) : [];
  const passage = (text: TextValue | undefined) => passageOf(kind, text, (number) => content("text.day", { number }));

  return (
    <>
      <Comparison
        hasMarks={!hasSource}
        before={{
          title: hasSource ? t("card.source", { language: t(`languages.${source}`) }) : t("card.current"),
          lang: hasSource ? source : locale,
          passage: passage(former),
          empty: t(task === "search" ? "card.automatic" : "card.empty"),
        }}
        after={{ title: t("card.proposal", { language: t(`languages.${locale}`) }), lang: locale, passage: passage(value) }}
      />
      {links.length > 0 && (
        <div className="text-13">
          <h4 className="font-medium">{t("card.links")}</h4>
          <ul className="mt-1 grid gap-1">
            {links.map(({ words, address }) => (
              <li key={address} className="break-words">
                <span lang={locale}>{words}</span> <span className="text-foreground-secondary">({address})</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

const LINK = /<a href="([^"]+)">([\s\S]*?)<\/a>/g;
/** The links that the former text did not have: they cannot be seen in the words alone. */
const newLinks = (html: string, former: string) =>
  [...html.matchAll(LINK)].filter(([, address]) => !former.includes(`href="${address}"`)).map(([, address, words]) => ({ address, words: readable("rich", words) }));

type EditorProps = { title: string; spec: TextSpec; lang: CardProps["page"]["locale"]; value: TextValue; onChange: (value: TextValue) => void };

function Editor({ title, spec, lang, value, onChange }: EditorProps) {
  const { t } = useTranslation("content");
  const id = useId();
  if (spec.kind !== "faq") {
    return (
      <div className="grid grid-cols-1 gap-1.5">
        <Label id={`${id}-label`} htmlFor={id} className="sr-only">
          {title}
        </Label>
        <TextInput id={id} spec={spec} lang={lang} value={value} days={Array.isArray(value) ? value.length : undefined} onChange={onChange} />
      </div>
    );
  }
  const rows = value as Question[];
  const parts = [
    { name: "question", spec: { kind: "line", max: 191 } },
    { name: "answer", spec: { kind: "text", max: spec.max } },
  ] as const;
  return rows.flatMap((row, index) =>
    parts.map(({ name, spec: part }) => {
      const control = `${id}-${index}-${name}`;
      return (
        <div key={control} className="grid grid-cols-1 gap-1.5">
          <Label htmlFor={control}>{name === "question" && rows.length > 1 ? t("faq.number", { number: index + 1 }) : t(`faq.${name}`)}</Label>
          <TextInput
            id={control}
            spec={part}
            lang={lang}
            value={row[name]}
            onChange={(text) => onChange(rows.with(index, { ...row, [name]: text as string }))}
          />
        </div>
      );
    }),
  );
}
