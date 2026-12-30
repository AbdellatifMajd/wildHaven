import { fold, readable } from "@/modules/assistant/readable";
import type { AssistantSuggestion, AssistantTask } from "@/modules/assistant/assistant.schema";
import { CONTENT_LOCALES, type ContentLocale, type Question } from "@/modules/shared/content.schema";
import { isWritten, type TextKind, type TextValue } from "@/modules/shared/text-fields";
import type { Order } from "./orders";
import type { Page } from "./page";

/** A suggestion, with what the owner did with it. */
export type Proposal = {
  id: string;
  field: string;
  locale: ContentLocale;
  /** As suggested, then as the owner corrects it. */
  value: TextValue;
  /** A question to add to the others; any other proposal takes the place of the present text. */
  isAdded: boolean;
  doubts: readonly string[];
  /** The doubts that the owner has checked, one by one. */
  checked: readonly string[];
  state: "open" | "used" | "refused";
  /** What it replaced in the form, for "Annuler". */
  before?: TextValue;
};

const questionsIn = ({ texts }: Page, locale: ContentLocale) => (texts[locale].faq ?? []) as Question[];

export function toProposal(suggestion: AssistantSuggestion, task: AssistantTask): Proposal {
  const { field, locale, value } = suggestion;
  const isAdded = task === "faq";
  // A page has one text by field and by language, but several new questions.
  const id = [field, locale, ...(isAdded ? [fold((value as Question[])[0].question)] : [])].join(":");
  return { ...suggestion, id, isAdded, checked: [], state: "open" };
}

/** A photo can be taken out of the form while its proposals wait. */
export const isInPage = ({ specs, photos }: Page, { field }: Proposal) => Object.hasOwn(specs, field) || photos.some(({ url }) => url === field);

/** What is decided in one go: a text, a question, or a photo in every language. */
export type Card = { id: string; field: string; proposals: readonly Proposal[] };
export function cardsOf({ photos, locale }: Page, proposals: readonly Proposal[]): Card[] {
  const keyOf = ({ id, field }: Proposal) => (photos.some(({ url }) => url === field) ? field : id);
  return [...new Set(proposals.map(keyOf))].map((id) => {
    // The language that the owner writes in comes first.
    const group = proposals.filter((proposal) => keyOf(proposal) === id).toSorted((one, other) => Number(other.locale === locale) - Number(one.locale === locale));
    return { id, field: group[0].field, proposals: group };
  });
}

/** A new answer takes the place of the former one, and the others stay. */
export const joined = (proposals: readonly Proposal[], news: readonly Proposal[]) => [
  ...proposals.map((proposal) => news.find(({ id }) => id === proposal.id) ?? proposal),
  ...news.filter(({ id }) => proposals.every((proposal) => proposal.id !== id)),
];

export const kindOf = ({ specs }: Page, field: string): TextKind => (Object.hasOwn(specs, field) ? specs[field].kind : "line");

/** The doubts that the text still contains, once the owner has corrected it. */
export function doubtsLeft({ value, doubts }: Proposal, kind: TextKind) {
  const text = fold(readable(kind, value));
  return doubts.filter((doubt) => text.includes(fold(doubt)));
}

const NEAR = 80;
/** A doubt with the words around it: "1 000 m" alone does not say what it measures. */
export function inContext({ value }: Proposal, kind: TextKind, doubt: string) {
  const text = readable(kind, value);
  const start = Math.max(0, fold(text).indexOf(fold(doubt)));
  const end = start + doubt.length;
  const lineBefore = text.slice(Math.max(0, start - NEAR), start).split("\n").at(-1) ?? "";
  const [lineAfter] = text.slice(end, end + NEAR).split("\n");
  // Three words; a space that does not break ("1 000 m") is inside a word.
  const before = /(?:[^ ]+ +){0,3}[^ ]*$/.exec(lineBefore)?.[0] ?? "";
  const after = /^[^ ]*(?: +[^ ]+){0,3}/.exec(lineAfter)?.[0] ?? "";
  return { before: before.length < lineBefore.length ? `…${before}` : before, after: after.length < lineAfter.length ? `${after}…` : after };
}

/** Nothing is used before each doubt was looked at. */
export const isChecked = (proposal: Proposal, kind: TextKind) => doubtsLeft(proposal, kind).every((doubt) => proposal.checked.includes(doubt));

/** What the form holds now, where the proposal would go; undefined when it is not known (a photo). */
export function currentOf({ texts, photos }: Page, { field, locale }: Pick<Proposal, "field" | "locale">): TextValue | undefined {
  if (field in texts[locale]) return texts[locale][field];
  const alts = photos.find(({ url }) => url === field)?.alts;
  return alts && (alts[locale] ?? "");
}

export const sameText = (kind: TextKind, one: TextValue | undefined, other: TextValue | undefined) => readable(kind, one) === readable(kind, other);

/** What the form holds once the proposal is used: a new question goes after the others. */
export const usedValue = (page: Page, { locale, value, isAdded }: Proposal): TextValue =>
  isAdded ? [...questionsIn(page, locale).filter((row) => isWritten([row])), ...(value as Question[])] : value;

/** What the form held before the proposal was used; undefined when it is not known, or when the text was changed since. */
export function undoneValue(page: Page, { field, locale, value, before, isAdded }: Proposal): TextValue | undefined {
  if (!isAdded) return sameText(kindOf(page, field), currentOf(page, { field, locale }), value) ? before : undefined;
  const [added] = value as Question[];
  const rows = questionsIn(page, locale);
  // The other questions may have been added after this one.
  const index = rows.findLastIndex(({ question, answer }) => question === added.question && answer === added.answer);
  return index < 0 ? undefined : rows.toSpliced(index, 1);
}

const fillsEmptyPlace = (page: Page, place: Pick<Proposal, "field" | "locale">) => {
  const current = currentOf(page, place);
  return current !== undefined && !isWritten(current);
};

/** Cards that only fill empty places and have nothing to check: the ones that can be used in one go. */
export const readyTogether = (page: Page, proposals: readonly Proposal[]) =>
  cardsOf(page, proposals).filter((card) =>
    card.proposals.every(
      (proposal) =>
        proposal.state === "open" && !proposal.isAdded && fillsEmptyPlace(page, proposal) && doubtsLeft(proposal, kindOf(page, proposal.field)).length === 0,
    ),
  );

/** The assistant describes a photo in every language: when some are written, only the others are proposed. */
function isWanted({ photos }: Page, { field, locale }: AssistantSuggestion) {
  const alts = photos.find(({ url }) => url === field)?.alts;
  const empty = alts ? CONTENT_LOCALES.filter((language) => !alts[language]?.trim()) : [];
  return empty.length === 0 || empty.includes(locale);
}

/** The proposals to show, and what was asked without one: the text was already good, or the assistant could not write it. */
export function sortOut(page: Page, order: Order, suggestions: readonly AssistantSuggestion[]) {
  // No new question is not a failure: the texts answer nothing else.
  if (order.task === "faq") return { changed: suggestions, unchanged: [], unanswered: [] };
  const isUnchanged = ({ field, locale, value }: AssistantSuggestion) => sameText(kindOf(page, field), currentOf(page, { field, locale }), value);
  const wanted = suggestions.filter((suggestion) => isWanted(page, suggestion));
  const same = wanted.filter(isUnchanged);
  const changed = wanted.filter((suggestion) => !isUnchanged(suggestion));
  const fields = order.fields.filter((field) => changed.every((suggestion) => suggestion.field !== field));
  return {
    changed,
    unchanged: fields.filter((field) => same.some((suggestion) => suggestion.field === field)),
    unanswered: fields.filter((field) => same.every((suggestion) => suggestion.field !== field)),
  };
}
