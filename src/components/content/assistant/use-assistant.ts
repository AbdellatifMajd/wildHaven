"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { AssistantTask } from "@/modules/assistant/assistant.schema";
import { readable } from "@/modules/assistant/readable";
import type { ContentLocale, Question } from "@/modules/shared/content.schema";
import type { TextValue } from "@/modules/shared/text-fields";
import { useLazyGetAssistantStatusQuery, useSuggestTextsMutation } from "@/store/api/assistant-api";
import { failureOf, type Failure } from "./failures";
import { questionOf, targetsOf, tasksOf, usualOf, type Avoided, type Order } from "./orders";
import type { Page } from "./page";
import { currentOf, isInPage, joined, kindOf, sortOut, toProposal, undoneValue, usedValue, type Card, type Proposal } from "./proposals";

type Session = {
  /** `opening`: is it set up? `choice`: the owner says what to write. */
  stage: "opening" | "choice" | "working" | "failed" | "ready";
  failure: Failure | null;
  /** What is being chosen, then what was asked. */
  order: Order;
  /** What the proposals answer: the owner may choose something else while they wait. */
  asked: Order;
  proposals: readonly Proposal[];
  /** Fields that were asked: already good, or still without an answer. */
  unchanged: readonly string[];
  unanswered: readonly string[];
  missing: readonly string[];
  /** Requests left today, once it is known. */
  remaining: number | null;
  /** Cards that are being written again, and why the last try of the others failed. */
  busy: readonly string[];
  failures: Readonly<Record<string, Failure>>;
};

const EMPTY = { failure: null, proposals: [], unchanged: [], unanswered: [], missing: [], remaining: null, busy: [], failures: {} } as const;

const without = <V>(record: Readonly<Record<string, V>>, id: string) => Object.fromEntries(Object.entries(record).filter(([key]) => key !== id));

/** What the panel shows once nothing is being written any more. */
const stopped = ({ stage, proposals }: Session): Partial<Session> => ({
  busy: [],
  stage: stage === "opening" || stage === "working" ? (proposals.length > 0 ? "ready" : "choice") : stage,
});

/** What is asked when the panel opens. */
function firstOrder(page: Page, task: AssistantTask | undefined, target: ContentLocale | undefined): Order {
  const chosen = task ?? tasksOf(page)[0] ?? "improve";
  const order = { task: chosen, target: target ?? (chosen === "translate" ? targetsOf(page)[0] : undefined) ?? page.locale };
  return { ...order, fields: usualOf(page, order) };
}

type Opening = {
  task?: AssistantTask;
  target?: ContentLocale;
  /** Puts a text in the form (`field`: a field, or the path of a photo). */
  onPlace: (field: string, locale: ContentLocale, value: TextValue) => void;
};

export type Assistant = ReturnType<typeof useAssistant>;

/** A visit to the assistant: what is asked, what it proposes and what the owner decides. The form only changes in `use` and `undo`. */
export function useAssistant(page: Page, { task, target, onPlace }: Opening) {
  const { i18n } = useTranslation();
  const [askStatus] = useLazyGetAssistantStatusQuery();
  const [suggest] = useSuggestTextsMutation();
  const [isOpen, setIsOpen] = useState(false);
  const [session, setSession] = useState<Session>(() => {
    const order: Order = { task: task ?? "improve", target: page.locale, fields: [] };
    return { ...EMPTY, stage: "opening", order, asked: order };
  });
  const running = useRef(new Set<{ abort: () => void }>());

  const change = (patch: Partial<Session> | ((session: Session) => Partial<Session>)) =>
    setSession((current) => ({ ...current, ...(typeof patch === "function" ? patch(current) : patch) }));

  const stop = () => running.current.forEach((request) => request.abort());
  // Another page is opened: nobody waits for the answers any more.
  useEffect(() => {
    const requests = running.current;
    return () => requests.forEach((request) => request.abort());
  }, []);

  /** Null when it was stopped. */
  async function answerTo<T>(request: { abort: () => void; unwrap: () => Promise<T> }): Promise<{ data: T } | { failure: Failure } | null> {
    running.current.add(request);
    try {
      return { data: await request.unwrap() };
    } catch (error) {
      if ((error as Error).name !== "AbortError") return { failure: failureOf(error) };
      change(stopped);
      return null;
    } finally {
      running.current.delete(request);
    }
  }
  const ask = (order: Order, avoided?: Avoided) => answerTo(suggest(questionOf(page, order, i18n.language === "en" ? "en" : "fr", avoided)));

  /** `kept`: what stays on the screen when only a part is asked again. */
  async function start(order: Order, kept: Pick<Session, "proposals" | "unchanged" | "missing"> = EMPTY) {
    const { proposals, unchanged, missing } = kept;
    change({ stage: "working", failure: null, order, asked: order, proposals, unchanged, unanswered: order.fields, missing, failures: {} });
    const answer = await ask(order);
    if (!answer) return;
    if ("failure" in answer) return change({ stage: "failed", failure: answer.failure });
    const { suggestions, remaining } = answer.data;
    const news = sortOut(page, order, suggestions);
    change({
      stage: "ready",
      proposals: joined(proposals, news.changed.map((suggestion) => toProposal(suggestion, order.task))),
      unchanged: [...unchanged, ...news.unchanged],
      unanswered: news.unanswered,
      missing: [...new Set([...missing, ...answer.data.missing])],
      remaining,
    });
  }

  /** To the proposals that are already there, or else to the choice. */
  const back = () =>
    change(({ proposals, order, asked }) => {
      const isWaiting = proposals.length > 0;
      return { failure: null, stage: isWaiting ? "ready" : "choice", order: isWaiting ? asked : order };
    });

  async function open() {
    setIsOpen(true);
    // What was not decided last time is still there.
    if (session.proposals.some(({ state }) => state === "open")) return back();
    const order = firstOrder(page, task, target);
    change({ ...EMPTY, stage: "opening", order });
    const status = await answerTo(askStatus());
    if (!status) return;
    if ("failure" in status) return change({ stage: "failed", failure: status.failure });
    const { isAvailable, remaining } = status.data;
    change({ remaining });
    if (!isAvailable || remaining === 0) return change({ stage: "failed", failure: isAvailable ? "ASSISTANT_LIMIT" : "ASSISTANT_OFF" });
    // The button said what it does: with something to write, it is the request.
    if (task && task !== "improve" && order.fields.length > 0) return start(order);
    change({ stage: "choice" });
  }

  const update = (id: string, patch: Partial<Proposal>) =>
    change(({ proposals }) => ({ proposals: proposals.map((proposal) => (proposal.id === id ? { ...proposal, ...patch } : proposal)) }));

  /** One text (or one photo) written again, without the others. */
  async function again({ id, field, proposals }: Card) {
    change(({ busy, failures }) => ({ busy: [...busy, id], failures: without(failures, id) }));
    const [{ isAdded, locale }] = proposals;
    const others = isAdded ? session.proposals.filter((other) => other.isAdded && other.id !== id) : [];
    const refused = proposals.length === 1 ? proposals[0].value : proposals.map(({ value }) => readable(kindOf(page, field), value)).join("\n");
    const answer = await ask(
      { ...session.order, target: locale, fields: [field] },
      { refused, questions: others.flatMap(({ value }) => value as Question[]) },
    );
    change(({ busy }) => ({ busy: busy.filter((other) => other !== id) }));
    if (!answer) return;
    if ("failure" in answer) return change(({ failures }) => ({ failures: { ...failures, [id]: answer.failure } }));
    const news = answer.data.suggestions.map((suggestion) => toProposal(suggestion, session.order.task));
    const found = proposals.flatMap((former) => {
      const next = isAdded ? news[0] : news.find((one) => one.id === former.id);
      return next ? [{ ...next, id: former.id }] : [];
    });
    const { remaining } = answer.data;
    change(({ proposals: now, failures }) => {
      // Used or refused in the meantime: another text comes too late.
      if (now.find((one) => one.id === proposals[0].id)?.state !== "open") return { remaining };
      if (found.length === 0) return { remaining, failures: { ...failures, [id]: "ASSISTANT_UNUSABLE" } };
      return { remaining, proposals: joined(now, found) };
    });
  }

  return {
    ...session,
    proposals: session.proposals.filter((proposal) => isInPage(page, proposal)),
    isOpen,
    open,
    close() {
      setIsOpen(false);
      stop();
    },
    stop,
    choose: (order: Order) => change({ order }),
    back,
    /** Starts again from what is still to write. */
    askOther: () => change({ stage: "choice", order: { ...session.order, fields: usualOf(page, session.order) } }),
    start: () => start(session.order),
    retry: () => (session.remaining === null ? open() : start(session.order, session)),
    askLeft: () => start({ ...session.order, fields: session.unanswered }, session),
    again,
    edit: (id: string, value: TextValue) => update(id, { value }),
    check: (id: string, checked: readonly string[]) => update(id, { checked }),
    use(proposal: Proposal) {
      onPlace(proposal.field, proposal.locale, usedValue(page, proposal));
      update(proposal.id, { state: "used", before: currentOf(page, proposal) });
    },
    refuse: ({ id }: Proposal) => update(id, { state: "refused" }),
    /** Puts back what was in the form, or shows a refused proposal again. */
    undo(proposal: Proposal) {
      const before = proposal.state === "used" ? undoneValue(page, proposal) : undefined;
      if (before !== undefined) onPlace(proposal.field, proposal.locale, before);
      update(proposal.id, { state: "open", before: undefined });
    },
  };
}
