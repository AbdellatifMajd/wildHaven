import type { ContentLocale } from "@/modules/shared/content.schema";
import { spanOf, spansOf, without, type Span } from "./span";

/**
 * Figures of a text, in English, French and Spanish: "4,167 m", "4 167 m" and "4167 metros" are
 * the same one, and so are "four days", "quatre jours" and "4-day". Every function works on a
 * folded text (../readable.ts): no capital, no accent, plain spaces.
 */

type Kind =
  | "length" | "hours" | "days" | "nights" | "months" | "years" | "centuries"
  | "people" | "percent" | "degrees" | "weight" | "volume" | "stars"
  | "eur" | "mad" | "usd" | "gbp";
type Unit = { kind: Kind; factor: number };

export type Figure = Span & {
  /** Every way to read it: "4,167" is 4167 in English and 4.167 in French. */
  values: number[];
  unit: Unit | null;
  /** "one", "une", "un": an article most of the time. */
  isArticle?: boolean;
  /** A rank, not a quantity: "third", "3e", "day 3". */
  isOrdinal?: boolean;
};

/* ---------- units ---------- */

const UNITS: readonly [Kind, number, string][] = [
  ["length", 1, "m|met(?:re|er|ro)s?|msnm|masl"],
  ["length", 1000, "kms?|kilomet(?:re|er|ro)s?"],
  ["length", 1609.344, "miles?|millas?"],
  ["length", 0.3048, "ft|feet|foot|pieds?|pies?"],
  ["hours", 1, "h|hrs?|hours?|heures?|horas?"],
  ["hours", 1 / 60, "mins?|minut(?:e|o)s?"],
  ["days", 1, "days?|j|jours?|journees?|dias?|jornadas?"],
  ["days", 7, "weeks?|semaines?|semanas?"],
  ["nights", 1, "nights?|nuits?|nuitees?|noches?"],
  ["months", 1, "months?|mois|mes(?:es)?"],
  ["years", 1, "years?|ans?|annees?|anos?"],
  ["centuries", 1, "century|centuries|siecles?|siglos?"],
  [
    "people",
    1,
    "people|persons?|pax|adults?|participants?|travell?ers?|guests?|hikers?|trekkers?|walkers?|riders?|visitors?|clients?" +
      "|personnes?|adultes?|voyageurs?|randonneurs?|marcheurs?|cavaliers?|visiteurs?" +
      "|personas?|adult[oa]s?|participantes?|viajer[oa]s?|senderistas?|jinetes?|visitantes?|clientes?|huespedes?",
  ],
  ["percent", 1, "%|per ?cent|pour cent|por ciento"],
  ["degrees", 1, "°(?: ?c)?|degrees?|degres?|grados?"],
  ["weight", 1, "kgs?|kilos?|kilogram(?:me|o)?s?"],
  ["volume", 1, "l|lit(?:re|er|ro)s?"],
  ["stars", 1, "stars?|etoiles?|estrellas?"],
  ["eur", 1, "€|eur|euros?"],
  ["mad", 1, "mad|dhs?|dirhams?"],
  ["usd", 1, "\\$|usd|dollars?|dolar(?:es)?"],
  ["gbp", 1, "£|gbp|pounds?|livres sterling|libras?"],
];
const UNIT_WORDS = UNITS.map(([, , words]) => words).join("|");
const UNIT_PATTERNS = UNITS.map(([kind, factor, words]) => ({ unit: { kind, factor }, pattern: new RegExp(`^(?:${words})$`) }));
const unitOf = (word: string): Unit | null => UNIT_PATTERNS.find(({ pattern }) => pattern.test(word))?.unit ?? null;

const HOURS: Unit = { kind: "hours", factor: 1 };
const DAYS: Unit = { kind: "days", factor: 1 };
const CENTURIES: Unit = { kind: "centuries", factor: 1 };

/* ---------- numbers in digits ---------- */

/** "4 167", "4,167.5", "12". A space only joins groups of three digits. */
const DIGITS = /(?<![\d.,a-z])(?:\d{1,3}(?:[ ']\d{3})+(?:[.,]\d+)?(?!\d)|\d+(?:[.,]\d+)*)/g;

function readings(digits: string): number[] {
  const number = digits.replace(/[ ']/g, "");
  const marks = number.match(/[.,]/g) ?? [];
  if (marks.length === 0) return [Number(number)];
  const last = Math.max(number.lastIndexOf("."), number.lastIndexOf(","));
  const unmarked = (text: string) => text.replace(/[.,]/g, "");
  const thousands = Number(unmarked(number));
  const decimal = Number(`${unmarked(number.slice(0, last))}.${number.slice(last + 1)}`);
  if (!/^\d{1,3}([.,]\d{3})+$/.test(number)) return [decimal];
  // "1,250,000" can only be thousands; "4,167" is 4167 or 4.167.
  return marks.length > 1 && new Set(marks).size === 1 ? [thousands] : [thousands, decimal];
}

/* ---------- numbers in words ---------- */

type Words = ReadonlyMap<string, number>;
const inOrder = (words: string, first = 1, step = 1) => words.split(" ").map((word, index) => [word, first + index * step] as const);
const each = (value: number, words: string) => words.split(" ").map((word) => [word, value] as const);

const NUMBERS: Record<ContentLocale, Words> = {
  en: new Map([
    ...inOrder("one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen"),
    ...inOrder("twenty thirty forty fifty sixty seventy eighty ninety hundred", 20, 10),
    ...each(1000, "thousand"),
  ]),
  fr: new Map([
    ...inOrder("un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize"),
    ...inOrder("vingt trente quarante cinquante soixante", 20, 10),
    ...each(1, "une"),
    ...each(20, "vingts"),
    ...each(100, "cent cents"),
    ...each(1000, "mille"),
  ]),
  es: new Map([
    ...inOrder("uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve"),
    ...inOrder("veinte veintiuno veintidos veintitres veinticuatro veinticinco veintiseis veintisiete veintiocho veintinueve", 20),
    ...inOrder("treinta cuarenta cincuenta sesenta setenta ochenta noventa cien", 30, 10),
    ...inOrder("doscientos trescientos cuatrocientos quinientos seiscientos setecientos ochocientos novecientos", 200, 100),
    ...each(1, "un una"),
    ...each(100, "ciento"),
    ...each(1000, "mil"),
  ]),
};

/** Words that say a number alone, never a part of a longer one. */
const AMOUNTS: Record<ContentLocale, Words> = {
  en: new Map([...each(2, "both twice"), ...each(12, "dozen dozens"), ...each(100, "hundreds"), ...each(1000, "thousands")]),
  fr: new Map([
    ...each(10, "dizaine dizaines"),
    ...each(12, "douzaine douzaines"),
    ...inOrder("quinzaine vingtaine", 15, 5),
    ...each(30, "trentaine"),
    ...each(100, "centaine centaines"),
    ...each(1000, "millier milliers"),
  ]),
  es: new Map([
    ...each(2, "ambos ambas"),
    ...each(10, "decena decenas"),
    ...each(12, "docena docenas"),
    ...each(100, "cientos centenar centenares"),
    ...each(1000, "miles"),
  ]),
};

/** From the second one: "first" says no figure. */
const ORDINALS: Record<ContentLocale, Words> = {
  en: new Map(inOrder("second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth", 2)),
  fr: new Map([
    ...inOrder("deuxieme troisieme quatrieme cinquieme sixieme septieme huitieme neuvieme dixieme onzieme douzieme", 2),
    ...each(2, "second seconde"),
  ]),
  es: new Map([
    ...inOrder("segundo tercero cuarto quinto sexto septimo octavo noveno decimo", 2),
    ...inOrder("segunda tercera cuarta quinta sexta septima octava novena decima", 2),
    ...each(3, "tercer"),
  ]),
};

const isNumberWord = (word: string, locale: ContentLocale) =>
  [NUMBERS, AMOUNTS, ORDINALS].some((words) => words[locale].has(word));

/** What stands between two words of one number: "twenty-four", "one hundred and fifty", "vingt et un", "treinta y cinco". */
const LINK = /^(?:[ -]| (?:and|et|y) )$/;

/** Adds a word to a number, or answers null when the word starts another number: "two three-hour walks". */
function join(total: number, value: number) {
  const group = total % 1000;
  const thousands = total - group;
  if (value === 1000) return thousands === 0 ? total * 1000 : null;
  if (group === 0) return total + value;
  if (value === 100) return group < 10 ? thousands + group * 100 : null;
  if (group === 4 && value === 20) return thousands + 80; // quatre-vingts
  const rest = group % 100;
  if (rest === 0) return value < 100 ? total + value : null;
  if (value < 10 && rest % 10 === 0 && (rest > 10 || value >= 7)) return total + value;
  return value < 20 && (rest === 60 || rest === 80) ? total + value : null; // soixante-dix, quatre-vingt-dix
}

function numbersInWords(text: string, locale: ContentLocale): Figure[] {
  const found: Figure[] = [];
  let last: { figure: Figure; canGrow: boolean } | null = null;
  const add = (figure: Figure, canGrow: boolean) => {
    found.push(figure);
    last = { figure, canGrow };
  };

  for (const { 0: word, index: start } of text.matchAll(/[a-z]+/g)) {
    const end = start + word.length;
    const number = NUMBERS[locale].get(word);
    const amount = AMOUNTS[locale].get(word);
    const ordinal = ORDINALS[locale].get(word);
    const previous = last as { figure: Figure; canGrow: boolean } | null;
    const isNext = previous?.canGrow && LINK.test(text.slice(previous.figure.end, start));
    const joined = number !== undefined && previous && isNext ? join(previous.figure.values[0], number) : null;

    if (joined !== null && previous) Object.assign(previous.figure, { values: [joined], end, isArticle: false });
    else if (number !== undefined) add({ values: [number], unit: null, start, end, isArticle: number === 1 }, true);
    else if (amount !== undefined) add({ values: [amount], unit: null, start, end }, false);
    else if (ordinal !== undefined) add({ values: [ordinal], unit: null, start, end, isOrdinal: true }, false);
  }
  return found;
}

/* ---------- figures read with their unit ---------- */

type Reading = Pick<Figure, "values" | "unit" | "isOrdinal">;
const hours = (...values: number[]): Reading => ({ values, unit: HOURS });

const ROMAN: Record<string, number> = { i: 1, v: 5, x: 10 };
const fromRoman = (text: string) =>
  [...text].reduce((total, sign, index) => total + (ROMAN[sign] < (ROMAN[text[index + 1]] ?? 0) ? -ROMAN[sign] : ROMAN[sign]), 0);
const century = (roman: string): Reading => ({ values: [fromRoman(roman)], unit: CENTURIES });

const PATTERNS: readonly [RegExp, (groups: readonly string[]) => Reading][] = [
  // "8:30 am", "2 p.m.": an hour of the afternoon is also read as it is written.
  [
    /(?<![\d:.,])(\d{1,2})(?:[:.](\d{2}))? ?([ap])\.? ?m\b\.?/g,
    ([, hour, minutes, half]) => {
      const time = Number(hour) + Number(minutes ?? 0) / 60;
      return half === "p" && time < 12 ? hours(time + 12, time) : hours(time);
    },
  ],
  // "8:30", "8 h 30", "1h15"
  [/(?<![\d:.,])(\d{1,2})(?::| ?h ?)([0-5]\d)(?!\d)/g, ([, hour, minutes]) => hours(Number(hour) + Number(minutes) / 60)],
  [/\b(?:three quarters of an hour|trois quarts d'heure|tres cuartos de hora)\b/g, () => hours(0.75)],
  [/\b(?:quarter of an hour|quart d'heure|cuarto de hora)\b/g, () => hours(0.25)],
  [/\b(?:half[ -](?:an )?hour|demi[ -]heure|media hora)\b/g, () => hours(0.5)],
  [/\b(?:half[ -](?:a )?day|demi[ -]journee|media jornada|medio dia)s?\b/g, () => ({ values: [0.5], unit: DAYS })],
  [/\b([ivx]+)(?:e|eme)? siecle\b/g, ([, roman]) => century(roman)],
  [/\bsiglo ([ivx]+)\b/g, ([, roman]) => century(roman)],
  // "J2", "D3"
  [/(?<![a-z\d])[jd](\d{1,2})(?![\d:]|[.,]\d)/g, ([, day]) => ({ values: [Number(day)], unit: DAYS, isOrdinal: true })],
];

/** What looks like a number and counts nothing: "4x4", "un minibus neuf". */
const NOT_FIGURES: Partial<Record<ContentLocale | "all", RegExp>> = {
  all: /\b4 ?[x×] ?4\b/g,
  fr: /\bneuf(?= (?:et|ou|avec|de|a|pour|qui|dans|en|est|sont)\b|[.,;:!?)]|\n|$)/g,
};

/* ---------- the unit of a number ---------- */

const HALF_MORE = " (?:and a half|et demie?|y medi[oa])";
const NEXT_UNIT = new RegExp(`^((?:${HALF_MORE})?) ?-? ?(${UNIT_WORDS})(?![a-z0-9])((?:${HALF_MORE})?)`);
/** "une dizaine de kilomètres", "hundreds of people" */
const AMOUNT_LINK = /^ (?:of|de|d') ?/;
/** "six walking days": one or two words in between, never a link to something else. */
const FAR_UNIT = /^((?:[ -](?!(?:and|or|to|of|et|ou|de|du|des|a|y|o|en|in|with|avec|con|for|pour|para|per|par|por)\b)[a-z]+){1,2})[ -]([a-z]{4,})(?![a-z])/;
const ORDINAL_END = /^(?:st|nd|rd|th|er|ere|re|e|eme|nde?|\.?[ºª])(?![a-z0-9])/;
const MONEY_BEFORE = /(€|\$|£|\b(?:eur|mad|usd|gbp|dhs?)) ?$/;
const DAY_BEFORE = /\b(?:days?|jours?|dias?|jornadas?|etapes?|etapas?|stages?|steps?) $/;

function withUnit(text: string, figure: Figure, locale: ContentLocale): Figure {
  if (figure.unit) return figure;
  const before = text.slice(Math.max(0, figure.start - 12), figure.start);
  const link = AMOUNTS[locale].has(text.slice(figure.start, figure.end)) ? AMOUNT_LINK.exec(text.slice(figure.end, figure.end + 6)) : null;
  const from = figure.end + (link?.[0].length ?? 0);
  const after = `${link ? " " : ""}${text.slice(from, from + 60)}`;
  const endOf = (match: RegExpExecArray) => from + match[0].length - (link ? 1 : 0);

  const money = MONEY_BEFORE.exec(before);
  if (money) return { ...figure, start: figure.start - money[0].length, unit: unitOf(money[1]) };

  const next = NEXT_UNIT.exec(after);
  if (next) {
    const unit = unitOf(next[2]);
    // "12th century" is the name of a century, like "XIIe siècle".
    const known = { ...figure, unit, end: endOf(next), isOrdinal: figure.isOrdinal && unit?.kind !== "centuries" };
    const hasHalf = next[1] !== "" || next[3] !== "";
    return hasHalf ? { ...known, values: figure.values.map((value) => value + 0.5), isArticle: false } : known;
  }

  const day = figure.isArticle ? null : DAY_BEFORE.exec(before);
  if (day) return { ...figure, start: figure.start - day[0].length, unit: DAYS, isOrdinal: true };

  const far = FAR_UNIT.exec(after);
  const unit = far && !far[1].split(/[ -]/).some((word) => isNumberWord(word, locale)) ? unitOf(far[2]) : null;
  return far && unit ? { ...figure, unit, end: endOf(far) } : figure;
}

/** What stands between the two ends of a range: "3 à 4 heures", "between 5 and 6 h", "days 2-4". */
const BETWEEN = /^ ?(?:-|\/|a|to|and|et|or|ou|y|o|au) ?$/;
const LEADING_UNITS: readonly Kind[] = ["days", "eur", "mad", "usd", "gbp"];

/** In a range, the unit is written once: after the last number, or before the first one ("days 2 to 4", "€40-50"). */
function shareUnits(text: string, figures: readonly Figure[]): Figure[] {
  const shared = figures.map((figure) => ({ ...figure }));
  for (let index = shared.length - 2; index >= 0; index--) {
    const [figure, next] = [shared[index], shared[index + 1]];
    if (!BETWEEN.test(text.slice(figure.end, next.start))) continue;
    if (!figure.unit && next.unit) Object.assign(figure, { unit: next.unit, isArticle: false });
    // Before the number, the unit is not a part of it: nothing separates its end from the link.
    else if (!next.unit && figure.unit && LEADING_UNITS.includes(figure.unit.kind) && /\d$/.test(text.slice(figure.start, figure.end))) {
      Object.assign(next, { unit: figure.unit, isOrdinal: figure.isOrdinal });
    }
  }
  return shared;
}

/** "une demi-journée", "cent pour cent": one figure, not two. The article gives way. */
const withoutOverlaps = (figures: readonly Figure[]) =>
  figures.filter((figure, index) => {
    const [previous, next] = [figures[index - 1], figures[index + 1]];
    if (figure.isArticle && next && next.start < figure.end) return false;
    return !previous || previous.end <= figure.start || (!!previous.isArticle && !figure.isArticle);
  });

/* ---------- reading a text ---------- */

/** "an hour", "a quiet week": this article counts only in front of a unit. "A few hours" is no figure. */
const ENGLISH_ARTICLE = new RegExp(
  `(?<![a-z])an?(?= (?:(?!(?:few|couple|half|quarter)\\b)[a-z]+ (?=[a-z]{4}))?(?:${UNIT_WORDS})(?![a-z0-9]))`,
  "g",
);

export function findFigures(folded: string, locale: ContentLocale): Figure[] {
  let text = folded;
  const found: Figure[] = [];
  const take = (figures: readonly Figure[]) => {
    found.push(...figures);
    text = without(text, figures);
  };

  for (const pattern of [NOT_FIGURES.all, NOT_FIGURES[locale]]) {
    if (pattern) text = without(text, spansOf(text, pattern));
  }
  for (const [pattern, read] of PATTERNS) {
    take(Array.from(text.matchAll(pattern), (match) => ({ ...read(match), ...spanOf(match) })));
  }
  take(
    Array.from(text.matchAll(DIGITS), (match) => {
      const { start, end } = spanOf(match);
      const ordinal = ORDINAL_END.exec(text.slice(end, end + 5));
      return { values: readings(match[0]), unit: null, start, end: end + (ordinal?.[0].length ?? 0), isOrdinal: ordinal !== null };
    }),
  );
  found.push(...numbersInWords(text, locale));
  if (locale === "en") {
    found.push(...spansOf(text, ENGLISH_ARTICLE).map((span) => ({ ...span, values: [1], unit: null, isArticle: true })));
  }

  found.sort((a, b) => a.start - b.start);
  return shareUnits(folded, withoutOverlaps(found.map((figure) => withUnit(folded, figure, locale))));
}

/* ---------- comparison ---------- */

/** Wide enough for a height converted into feet, not for a height rounded to the nearest ten. */
const isSame = (a: number, b: number) => Math.abs(a - b) <= Math.max(Math.abs(b), 1) * 1e-4;
const someSame = (a: readonly number[], b: readonly number[]) => a.some((value) => b.some((other) => isSame(value, other)));
const inUnit = ({ values, unit }: Figure) => values.map((value) => value * (unit?.factor ?? 1));

/** From this size, a number alone can only be the same one: a height, a year. */
const BIG = 100;
/** Units in front of which "one", "une" is a figure: an hour, a week have to be checked, not "a day". */
const MEASURES: readonly Kind[] = ["length", "hours", "eur", "mad", "usd", "gbp", "centuries"];
const isMeasure = (unit: Unit | null) => !!unit && (MEASURES.includes(unit.kind) || (unit.kind === "days" && unit.factor > 1));

export function isKnownFigure(figure: Figure, known: readonly Figure[]) {
  if (figure.isArticle && !isMeasure(figure.unit)) return true;
  return known.some((other) => {
    // "Day 3" does not say that something lasts three days.
    if (other.isOrdinal && !figure.isOrdinal) return false;
    if (figure.unit && other.unit) return figure.unit.kind === other.unit.kind && someSame(inUnit(figure), inUnit(other));
    if (!someSame(figure.values, other.values)) return false;
    // "3 valleys" is not known because the trip takes "3 days".
    return !other.unit || !!figure.unit || !!figure.isOrdinal || figure.values.some((value) => value >= BIG);
  });
}

/** The days of a trip by their number: "day 2" and "the second day" are never a new figure. */
export const dayFigures = (days: number): Figure[] =>
  Array.from({ length: days }, (_, index) => ({ values: [index + 1], unit: DAYS, isOrdinal: true, start: 0, end: 0 }));
