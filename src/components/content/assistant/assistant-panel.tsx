"use client";

import { useId } from "react";
import { AlertTriangle, Loader2, PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { AssistantTask, ContentKind } from "@/modules/assistant/assistant.schema";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { TextSpec, TextValue } from "@/modules/shared/text-fields";
import { ChoiceView } from "./choice-view";
import { isWorthRetrying, useFailureText } from "./failures";
import { toPhoto, type AssistantPhoto, type Page } from "./page";
import { cardsOf } from "./proposals";
import { ResultsView } from "./results-view";
import { useAssistant, type Assistant } from "./use-assistant";

export type { AssistantPhoto } from "./page";

export type AssistantPanelProps<F extends string> = {
  kind: ContentKind;
  specs: Readonly<Record<F, TextSpec>>;
  /** Fields it may write, in order. */
  fields: readonly F[];
  labelOf: (field: F) => string;
  texts: Readonly<Record<ContentLocale, Readonly<Record<F, TextValue>>>>;
  /** Language the owner writes in. */
  locale: ContentLocale;
  /** What the form knows apart from the texts, in English: "Duration: 4 days". */
  facts: readonly string[];
  /** Saved photos that it may look at and describe. */
  photos?: readonly AssistantPhoto[];
  onAccept: (locale: ContentLocale, field: F, value: TextValue) => void;
  onAcceptAlt?: (photoId: string, locale: ContentLocale, text: string) => void;
  /** Opens straight on one task (the button next to the translations or the Google preview). */
  task?: AssistantTask;
  /** Language to write (translations). */
  target?: ContentLocale;
  /** Label of the button; "Optimiser le contenu" by default. */
  label?: string;
};

/**
 * Discreet button "Optimiser le contenu" and the panel it opens: suggestions field by field,
 * next to the current text, to accept, edit, refuse or ask again. Nothing is changed before
 * the owner accepts it. Without an API key the panel says that the assistant is not set up.
 */
export function AssistantPanel<F extends string>({ labelOf, onAccept, onAcceptAlt, photos = [], task, target, label, ...content }: AssistantPanelProps<F>) {
  const { t } = useTranslation("assistant");
  const { t: common } = useTranslation();
  const statusId = useId();
  const page: Page = { ...content, photos: onAcceptAlt ? photos.map(toPhoto) : [] };
  const fieldOf = (name: string) => content.fields.find((field) => field === name);
  const photoAt = (url: string) => photos.findIndex((photo) => photo.url === url);

  const nameOf = (name: string) => {
    const field = fieldOf(name);
    return field ? labelOf(field) : t("choice.photo", { number: photoAt(name) + 1 });
  };
  const assistant = useAssistant(page, {
    task,
    target,
    onPlace(name, locale, value) {
      const field = fieldOf(name);
      if (field) onAccept(locale, field, value);
      else onAcceptAlt?.(photos[photoAt(name)].id, locale, value as string);
    },
  });
  const { stage, order } = assistant;
  const title = label ?? t("button");

  return (
    <Dialog open={assistant.isOpen} onOpenChange={(isOpen) => (isOpen ? void assistant.open() : assistant.close())}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <PenLine aria-hidden="true" />
          {title}
        </Button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-5xl"
        closeLabel={common("actions.close")}
        // A click next to the panel would lose a request that is being answered.
        onInteractOutside={(event) => stage === "working" && event.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <DialogBody className="grid grid-cols-1 content-start gap-4">
          <div id={statusId} role="status" tabIndex={-1} className="text-13 outline-none empty:hidden">
            <Status page={page} assistant={assistant} />
          </div>
          {stage === "failed" && <FailureView assistant={assistant} />}
          {stage === "choice" && <ChoiceView page={page} nameOf={nameOf} decided={{ task, target }} order={order} onChange={assistant.choose} />}
          {stage === "ready" && (
            <ResultsView page={page} nameOf={nameOf} assistant={assistant} onManyUsed={() => document.getElementById(statusId)?.focus()} />
          )}
        </DialogBody>
        <Footer assistant={assistant} />
      </DialogContent>
    </Dialog>
  );
}

/** Where the assistant is, said aloud by the screen readers at each change. */
function Status({ page, assistant }: { page: Page; assistant: Assistant }) {
  const { t } = useTranslation("assistant");
  const { stage, proposals } = assistant;

  if (stage === "opening" || stage === "working") {
    return (
      <div className="flex min-h-40 items-center justify-center gap-3 text-center">
        <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
        <div className="text-left">
          <p className="font-medium">{t(stage === "opening" ? "opening" : "working.title")}</p>
          {stage === "working" && <p className="text-foreground-secondary">{t("working.hint")}</p>}
        </div>
      </div>
    );
  }
  if (stage !== "ready") return null;
  const left = cardsOf(page, proposals).filter((card) => card.proposals[0].state === "open").length;
  const isAnyUsed = proposals.some(({ state }) => state === "used");
  return (
    <>
      <p className="font-medium">{left > 0 ? t("results.toRead", { count: left }) : t(proposals.length > 0 ? "results.allRead" : "results.none")}</p>
      {isAnyUsed && <p className="text-foreground-secondary">{t("results.save")}</p>}
    </>
  );
}

/** Why there is nothing to read. Not being set up is not an error: one sentence, and nothing else. */
function FailureView({ assistant: { failure } }: { assistant: Assistant }) {
  const { t } = useTranslation("assistant");
  const failureText = useFailureText();
  if (!failure) return null;
  if (failure === "ASSISTANT_OFF") return <p className="py-2 text-sm">{failureText(failure)}</p>;
  return (
    <div role="alert" className="flex items-start gap-3 py-2">
      <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div>
        <p className="text-sm font-medium">{failureText(failure)}</p>
        <p className="mt-0.5 text-13 text-foreground-secondary">{t("failed.intact")}</p>
      </div>
    </div>
  );
}

function Footer({ assistant }: { assistant: Assistant }) {
  const { t } = useTranslation("assistant");
  const { t: common } = useTranslation();
  const { stage, failure, remaining, order, proposals } = assistant;
  // As long as there is something to read, the buttons of the proposals come first.
  const isRead = proposals.every(({ state }) => state !== "open");
  const hasProposals = proposals.length > 0;
  const canChoose = remaining !== null && failure !== "ASSISTANT_OFF" && failure !== "ASSISTANT_LIMIT";
  const canGoBack = (stage === "failed" && (hasProposals || canChoose)) || (stage === "choice" && hasProposals);

  return (
    <DialogFooter>
      {!!remaining && (stage === "choice" || stage === "ready") && (
        <p className="mr-auto text-xs text-foreground-secondary max-sm:w-full">{t("results.remaining", { count: remaining })}</p>
      )}
      {(stage === "opening" || stage === "working") && (
        <Button type="button" variant="outline" onClick={assistant.stop}>
          {t("working.stop")}
        </Button>
      )}
      {canGoBack && (
        <Button type="button" variant="outline" onClick={assistant.back}>
          {t(hasProposals ? "results.back" : "failed.back")}
        </Button>
      )}
      {stage === "failed" && failure && isWorthRetrying(failure) && (
        <Button type="button" onClick={assistant.retry}>
          {common("actions.retry")}
        </Button>
      )}
      {stage === "ready" && (
        <Button type="button" variant="outline" onClick={assistant.askOther}>
          {t("results.other")}
        </Button>
      )}
      {stage === "choice" && (
        <Button type="button" disabled={order.fields.length === 0} onClick={assistant.start}>
          {t("choice.start")}
        </Button>
      )}
      {(stage === "ready" || (stage === "failed" && failure && !isWorthRetrying(failure))) && (
        <Button type="button" variant={isRead ? "default" : "outline"} onClick={assistant.close}>
          {common("actions.close")}
        </Button>
      )}
    </DialogFooter>
  );
}
