"use client";

import { useId, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { Check, Loader2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { isWorthRetrying, useFailureText } from "./failures";
import type { Page } from "./page";
import { doubtsLeft, inContext, isChecked, kindOf, undoneValue, type Card } from "./proposals";
import type { Assistant } from "./use-assistant";

export type CardProps = { card: Card; title: string; page: Page; assistant: Assistant };

type CardFrameProps = CardProps & {
  /** The words of its main button. */
  useLabel: string;
  doubtHint: string;
  /** Why it cannot be used, whatever the owner checks. */
  blocked?: string;
  /** More buttons, before the last one. */
  actions?: ReactNode;
  children: ReactNode;
};

/** A proposal and what the owner can do with it. Once it is decided, one line that can be undone. */
export function CardFrame({ card, title, page, assistant, useLabel, doubtHint, blocked, actions, children }: CardFrameProps) {
  const { t } = useTranslation("assistant");
  const failureText = useFailureText();
  const id = useId();
  const { proposals } = card;
  const { state, isAdded, locale } = proposals[0];
  const kind = kindOf(page, card.field);
  // A new question is its own title.
  const titleLang = isAdded ? locale : undefined;
  const isReady = proposals.every((proposal) => isChecked(proposal, kind));
  const isBusy = assistant.busy.includes(card.id);
  const failure = assistant.failures[card.id];
  const canAskAgain = !isBusy && (!failure || isWorthRetrying(failure));

  /** The buttons that were used are gone: the focus goes to what replaces them. */
  const decide = (action: () => void, focused: string) => {
    flushSync(action);
    document.getElementById(focused)?.focus();
  };
  const use = () => {
    if (blocked) return;
    if (!isReady) return document.querySelector<HTMLElement>(`[id="${id}-doubts"] input:not(:checked)`)?.focus();
    decide(() => proposals.forEach(assistant.use), `${id}-done`);
  };

  if (state !== "open") {
    const canUndo = state === "refused" || proposals.every((proposal) => undoneValue(page, proposal) !== undefined);
    const Icon = state === "used" ? Check : X;
    return (
      <article aria-labelledby={`${id}-title`} className="flex items-center gap-3 rounded-md border bg-muted px-4 py-3 text-13">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <div className="min-w-0 flex-1 sm:flex sm:flex-wrap sm:gap-x-3">
          <h3 id={`${id}-title`} lang={titleLang} className="font-semibold break-words">
            {title}
          </h3>
          <p id={`${id}-done`} tabIndex={-1} className="text-foreground-secondary outline-none">
            {t(state === "used" ? "card.used" : "card.refused")}
          </p>
        </div>
        {canUndo && (
          <Button type="button" variant="outline" size="sm" onClick={() => decide(() => proposals.forEach(assistant.undo), `${id}-title`)}>
            {t(state === "used" ? "card.undo" : "card.review")}
            <span className="sr-only">: {title}</span>
          </Button>
        )}
      </article>
    );
  }

  return (
    <article aria-labelledby={`${id}-title`} className="grid grid-cols-1 gap-3 rounded-md border p-4">
      <h3 id={`${id}-title`} lang={titleLang} tabIndex={-1} className="text-15 font-semibold outline-none">
        {title}
      </h3>
      {children}
      <Doubts id={`${id}-doubts`} hint={doubtHint} card={card} page={page} onCheck={assistant.check} />
      {blocked && (
        <p id={`${id}-blocked`} className="text-13 text-foreground-secondary">
          {blocked}
        </p>
      )}
      {failure && (
        <p role="alert" className="text-13 font-medium text-destructive">
          {failureText(failure)}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {/* It stays reachable: the keyboard and the screen readers learn what is still to check. */}
        <Button
          type="button"
          size="sm"
          aria-disabled={!isReady || !!blocked}
          aria-describedby={blocked ? `${id}-blocked` : isReady ? undefined : `${id}-doubts-hint`}
          className="aria-disabled:bg-secondary aria-disabled:text-foreground-secondary"
          onClick={use}
        >
          <Check aria-hidden="true" />
          {useLabel}
        </Button>
        {actions}
        {/* It keeps the focus while the assistant writes. */}
        <Button type="button" variant="outline" size="sm" aria-disabled={!canAskAgain} onClick={() => canAskAgain && assistant.again(card)}>
          {isBusy && <Loader2 className="animate-spin" aria-hidden="true" />}
          {t(isBusy ? "card.writing" : "card.again")}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => decide(() => proposals.forEach(assistant.refuse), `${id}-done`)}>
          {t("card.refuse")}
        </Button>
      </div>
    </article>
  );
}

type DoubtsProps = Pick<CardProps, "card" | "page"> & { id: string; hint: string; onCheck: Assistant["check"] };

/** What the texts do not say: each point is ticked alone before the proposal can be used. */
function Doubts({ id, hint, card, page, onCheck }: DoubtsProps) {
  const { t } = useTranslation("assistant");
  const { proposals, field } = card;
  const doubts = proposals.flatMap((proposal) => doubtsLeft(proposal, kindOf(page, field)).map((text) => ({ proposal, text })));
  if (doubts.length === 0) return null;
  return (
    <fieldset id={id} className="grid min-w-0 grid-cols-1 gap-1 rounded-md border border-border-strong px-3 pt-1 pb-2">
      <legend className="px-1 text-13 font-semibold">{t("doubts.title")}</legend>
      <p id={`${id}-hint`} className="px-1 text-13 text-foreground-secondary">
        {hint}
      </p>
      {doubts.map(({ proposal, text }) => {
        const { id: proposalId, locale, checked } = proposal;
        const { before, after } = inContext(proposal, kindOf(page, field), text);
        return (
          <label
            key={`${proposalId}-${text}`}
            className="flex min-h-8 cursor-pointer items-center gap-2.5 rounded-md px-1 text-13 hover:bg-muted has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40 touch:min-h-11"
          >
            <input
              type="checkbox"
              checked={checked.includes(text)}
              onChange={(event) => onCheck(proposalId, event.target.checked ? [...checked, text] : checked.filter((one) => one !== text))}
              className="size-4 shrink-0 cursor-pointer accent-foreground outline-none"
            />
            <span className="min-w-0 break-words text-foreground-secondary">
              <span lang={locale}>
                {before}
                <strong className="font-semibold text-foreground">{text}</strong>
                {after}
              </span>
              {proposals.length > 1 && ` (${t(`languages.${locale}`)})`}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
