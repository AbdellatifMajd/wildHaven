"use client";

import type { ClipboardEvent, KeyboardEvent, ReactNode } from "react";
import { Check, Copy, PenLine, RefreshCw, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { GrowingTextarea } from "@/components/shared/growing-textarea";
import { RichTextView } from "@/components/shared/rich-text/rich-text-view";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { Pair, References } from "@/hooks/translation-references";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { isWritten, type TextSpec, type TextValue } from "@/modules/shared/text-fields";
import { cn } from "@/utils/cn";
import { toLines } from "@/utils/text";
import type { FieldErrors } from "@/utils/validation";
import { FoldedSection } from "./folded-section";
import { WRITING_LOCALES } from "./language-tabs";
import { QUESTION_MAX } from "./question-rows";
import { EntryField, groupA11y, textA11y, TextLimit } from "./text-control";
import { TextInput } from "./text-field";
import { toPieces, translationState, withTexts, type Piece, type TranslationState } from "./translation-state";

type Texts<F extends string> = Readonly<Record<ContentLocale, Readonly<Record<F, TextValue>>>>;

export type TranslationsPanelProps<F extends string> = {
  specs: Readonly<Record<F, TextSpec>>;
  /** Fields to show, in order. */
  fields: readonly F[];
  labelOf: (field: F) => string;
  texts: Texts<F>;
  /** What each language follows: a source that changed since is "to be read again". */
  references: References<Texts<F>>;
  /** Language the owner writes in: the source shown on the left. */
  source: ContentLocale;
  errors: FieldErrors;
  /** Element id of the control at "texts.fr.title". */
  fieldId: (path: string) => string;
  onChange: (locale: ContentLocale, field: F, value: TextValue) => void;
  /** A translation was read again, and is still right. */
  onRead: (locale: ContentLocale, field: F) => void;
  /** The assistant's button for a language ("Proposer la traduction"), when it is available. */
  renderAction?: (locale: ContentLocale) => ReactNode;
};

/**
 * The texts of one language next to their translation in the two others, piece by piece: day by
 * day, line by line, question by question. Every control exists in the page, even in a folded
 * language: `goTo("texts.es.title")` opens it like any folded section.
 */
export function TranslationsPanel<F extends string>({ source, fields, renderAction, ...props }: TranslationsPanelProps<F>) {
  const { t } = useTranslation("content");
  const { specs, texts, references, labelOf, errors, fieldId, onChange, onRead } = props;
  const sections = WRITING_LOCALES.filter((locale) => locale !== source).map((locale) => ({
    locale,
    rows: fields.flatMap((field) => {
      const pairIn = (all: Texts<F>): Pair<TextValue> => ({ source: all[source][field], target: all[locale][field] });
      const isWrong = !!errors[`texts.${locale}.${field}`];
      const state = translationState(specs[field], pairIn(texts), pairIn(references[locale])) ?? (isWrong && "toWrite");
      return state ? [{ field, state, ...pairIn(texts) }] : [];
    }),
  }));
  const firstToDo = sections.find(({ rows }) => rows.some(({ state }) => state !== "done"))?.locale;

  if (sections.every(({ rows }) => rows.length === 0)) return <p className="text-13 text-foreground-secondary">{t("translations.nothing")}</p>;

  return (
    <div className="grid grid-cols-1 gap-3">
      {sections.map(({ locale, rows }) => (
        <FoldedSection
          key={`${source}-${locale}`}
          title={t(`languages.${locale}`)}
          hint={progress(rows, t)}
          heading="h3"
          defaultOpen={locale === firstToDo}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-13 text-foreground-secondary">{t("translations.help", { text: t(`translations.sourceText.${source}`) })}</p>
            {renderAction?.(locale)}
          </div>
          {rows.map(({ field, ...row }) => {
            const path = `texts.${locale}.${field}`;
            return (
              <Translation
                key={field}
                {...row}
                id={fieldId(path)}
                label={labelOf(field)}
                spec={specs[field]}
                languages={{ source, target: locale }}
                error={errors[path]}
                errorOf={(entry) => errors[`${path}.${entry}`]}
                onChange={(value) => onChange(locale, field, value)}
                onRead={() => onRead(locale, field)}
              />
            );
          })}
        </FoldedSection>
      ))}
    </div>
  );
}

/** "4 textes à écrire · 1 à relire", or that nothing is left. */
function progress(rows: readonly { state: TranslationState }[], t: ReturnType<typeof useTranslation<"content">>["t"]) {
  const count = (...states: TranslationState[]) => rows.filter(({ state }) => states.includes(state)).length;
  const toWrite = count("toWrite", "toComplete");
  const toCheck = count("toCheck");
  const parts = [toWrite > 0 && t("writing.missing", { count: toWrite }), toCheck > 0 && t("translations.toCheckCount", { count: toCheck })];
  return parts.filter(Boolean).join(" · ") || t("translations.complete");
}

type TranslationProps = Pair<TextValue> & {
  id: string;
  label: string;
  spec: TextSpec;
  state: TranslationState;
  languages: Pair<ContentLocale>;
  error?: string;
  errorOf: (entry: string) => string | undefined;
  onChange: (value: TextValue) => void;
  onRead: () => void;
};

/** One field: its name, what is left to do, then the source next to the translation. */
function Translation({ id, label, spec, state, languages, source, target, error, errorOf, onChange, onRead }: TranslationProps) {
  const { t } = useTranslation("content");
  const pieces = toPieces(spec.kind, source, target);
  /** Neither several controls nor the editor: what a label can lead to. */
  const isField = pieces.length === 0 && spec.kind !== "rich";
  const text = t(`translations.sourceText.${languages.source}`);
  /** A button that was used goes away: the text takes the focus. */
  const answer = (action: () => void) => () => {
    action();
    document.getElementById(id)?.focus();
  };
  const button = { type: "button", variant: "outline", size: "sm", className: "@2xl:ml-auto", "aria-describedby": `${id}-label` } as const;

  return (
    <div className="grid grid-cols-1 gap-2 border-t pt-4">
      <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1">
        {isField ? (
          <Label id={`${id}-label`} htmlFor={id}>
            {label}
          </Label>
        ) : (
          <Label id={`${id}-label`} asChild>
            <span>{label}</span>
          </Label>
        )}
        <StateMark state={state} text={text} />
        {/* A name or a place is often the same in every language. */}
        {spec.kind === "line" && state === "toWrite" && (
          <Button {...button} onClick={answer(() => onChange(source))}>
            <Copy aria-hidden="true" />
            {t("translations.copy", { text })}
          </Button>
        )}
        {state === "toCheck" && (
          <Button {...button} onClick={answer(onRead)}>
            <Check aria-hidden="true" />
            {t("translations.read")}
          </Button>
        )}
      </div>

      {pieces.length > 0 ? (
        <Pieces {...{ id, spec, languages, source, target, pieces, error, errorOf, onChange }} />
      ) : (
        <SideBySide source={<Source kind={spec.kind} text={source as string} lang={languages.source} />}>
          <TextInput id={id} spec={spec} value={target} lang={languages.target} error={error} onChange={onChange} />
        </SideBySide>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

function SideBySide({ source, children }: { source: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-1.5 @2xl:grid-cols-2 @2xl:gap-4">
      {source}
      {children}
    </div>
  );
}

/** The text to translate: read only, in its own language. */
function Source({ kind, text, lang }: { kind: TextSpec["kind"]; text: string; lang: ContentLocale }) {
  const { t } = useTranslation("content");
  // The same height as the control next to it.
  const size = kind === "line" ? "py-1.5 text-13" : "py-2 text-sm leading-relaxed";
  const className = "min-w-0 rounded-md border border-transparent bg-muted px-2.5 text-foreground-secondary";
  if (!isWritten(text)) return <p className={cn(className, size, "italic")}>{t("translations.untold")}</p>;
  if (kind === "rich") return <RichTextView lang={lang} value={text} className={cn(className, "py-2")} />;
  return (
    <p lang={lang} className={cn(className, size, "break-words whitespace-pre-wrap")}>
      {text.trim()}
    </p>
  );
}

type PiecesProps = Omit<TranslationProps, "label" | "state" | "onRead"> & { pieces: readonly Piece[] };

/** The pieces of a list, a programme or questions, each next to its source. */
function Pieces({ id, spec, languages, source, target, pieces, error, errorOf, onChange }: PiecesProps) {
  const { t } = useTranslation("content");
  const write = (key: string, texts: readonly string[]) => onChange(withTexts(spec.kind, source, target, key, texts));
  const isLimitedAsAWhole = spec.kind === "list" && !spec.perLine;
  const maxOf = (key: string) => (isLimitedAsAWhole ? Infinity : key.endsWith("question") ? QUESTION_MAX : spec.max);
  const labelOf = ({ key }: Piece) => {
    const [index, part] = key.split(".");
    const number = Number(index) + 1;
    if (part) return part === "question" ? t("faq.number", { number }) : t("faq.answer");
    return spec.kind === "days" && pieces.length > 1 ? t("text.day", { number }) : undefined;
  };

  return (
    <div {...groupA11y({ id, error })} className={cn("grid grid-cols-1 outline-none", spec.kind === "list" ? "gap-2" : "gap-3")}>
      {pieces.map((piece) => {
        const { key } = piece;
        const state = { id: `${id}.${key}`, text: piece.target, max: maxOf(key), error: errorOf(key) };
        const isBlank = !piece.source.trim() && !piece.target.trim();
        if (isBlank) return null;
        return (
          <EntryField key={key} {...state} label={labelOf(piece)}>
            <SideBySide source={<Source kind="text" text={piece.source} lang={languages.source} />}>
              <GrowingTextarea
                {...textA11y(state)}
                aria-label={spec.kind === "list" ? t("translations.line", { number: Number(key) + 1 }) : undefined}
                lang={languages.target}
                spellCheck
                minRows={1}
                value={piece.target}
                onChange={(event) => write(key, [event.target.value])}
                {...(spec.kind === "list" && lineHandlers(id, Number(key), (texts) => write(key, texts)))}
              />
            </SideBySide>
          </EntryField>
        );
      })}
      {isLimitedAsAWhole && <TextLimit id={id} text={target as string} max={spec.max} error={error} />}
    </div>
  );
}

/** In a list, Enter goes to the next line, and a list that is pasted fills the lines from this one on. */
const lineHandlers = (id: string, index: number, write: (texts: readonly string[]) => void) => ({
  onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    document.getElementById(`${id}.${index + 1}`)?.focus();
  },
  onPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    const lines = toLines(event.clipboardData.getData("text/plain"));
    if (lines.length < 2) return;
    event.preventDefault();
    write(lines);
  },
});

const STATE_ICONS: Record<TranslationState, LucideIcon> = { toWrite: PenLine, toComplete: PenLine, toCheck: RefreshCw, done: Check };

function StateMark({ state, text }: { state: TranslationState; text: string }) {
  const { t } = useTranslation("content");
  const Icon = STATE_ICONS[state];
  return (
    <span className={cn("flex items-center gap-1 text-xs", state === "done" ? "text-muted-foreground" : "font-medium text-foreground")}>
      <Icon className={cn("size-3.5 shrink-0", state === "toCheck" && "text-warning")} aria-hidden="true" />
      {t(`translations.${state}`, { text })}
    </span>
  );
}
