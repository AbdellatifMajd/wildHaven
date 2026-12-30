"use client";

import type { ReactNode } from "react";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { cn } from "@/utils/cn";
import { differences, linesOf, type Run } from "./differences";
import type { Passage } from "./passages";

type Side = { title: string; lang: ContentLocale; passage: Passage };

type ComparisonProps = {
  /** `empty`: said in place of a text that is not written. */
  before: Side & { empty: string };
  after: Side;
  /** The two texts are in the same language: what changes is marked. */
  hasMarks: boolean;
};

const unmarked = ({ text }: Passage): Run[] => [{ text, isChanged: false }];

/** Two versions of a text side by side; what goes is crossed out, what comes is underlined. */
export function Comparison({ before, after, hasMarks }: ComparisonProps) {
  const isEmpty = before.passage.text === "";
  const runs = hasMarks && !isEmpty ? differences(before.passage.text, after.passage.text) : { before: unmarked(before.passage), after: unmarked(after.passage) };
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
      <Version title={before.title} lang={isEmpty ? undefined : before.lang} className="bg-muted">
        {isEmpty ? <p className="text-foreground-secondary italic">{before.empty}</p> : <Lines runs={runs.before} titles={before.passage.titles} changed="del" />}
      </Version>
      <Version title={after.title} lang={after.lang} className="border-border-strong">
        <Lines runs={runs.after} titles={after.passage.titles} changed="ins" />
      </Version>
    </div>
  );
}

type VersionProps = { title: string; lang?: ContentLocale; className: string; children: ReactNode };

function Version({ title, lang, className, children }: VersionProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <h4 className="text-xs font-medium text-foreground-secondary">{title}</h4>
      <div lang={lang} className={cn("flex-1 rounded-md border px-3 py-2.5 text-sm leading-relaxed break-words whitespace-pre-wrap", className)}>
        {children}
      </div>
    </div>
  );
}

const LOOKS = {
  del: "text-foreground-secondary line-through",
  ins: "bg-selected underline decoration-foreground-secondary underline-offset-3",
} as const;

function Lines({ runs, titles, changed: Mark }: { runs: readonly Run[]; titles: Passage["titles"]; changed: "ins" | "del" }) {
  return linesOf(runs).map((line, number) => (
    <p key={number} className={titles.has(number) ? "font-semibold not-first:mt-3" : "not-first:mt-1.5"}>
      {line.map(({ text, isChanged }, index) =>
        isChanged ? (
          <Mark key={index} className={LOOKS[Mark]}>
            {text}
          </Mark>
        ) : (
          text
        ),
      )}
    </p>
  ));
}
