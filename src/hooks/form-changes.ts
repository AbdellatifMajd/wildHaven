/**
 * What somebody changed in a form, value by value: enough to put it back on another version of
 * what is stored, after a save that was refused or a tab that was closed. Without React.
 */

/** A value that was changed: where it is, what it was when the form was opened, what it is now. */
export type Change = { path: string[]; from?: unknown; to?: unknown };

/** Gone through, down to each text. Any other value changes as a whole: a map, the days of a trip, rows of prices. */
const GROUPS: readonly string[] = ["texts", "alts", "profiles", "legal"];
/** Things picked from a list: what one person adds or takes away does not undo what another one did. */
const PICKED: readonly string[] = ["gallery", "destinationIds", "experienceIds", "languages"];

type Values = Readonly<Record<string, unknown>>;
type Item = string | { id: string };

/** A text that is not there yet is an empty one. */
const isSame = (a: unknown = "", b: unknown = "") => a === b || JSON.stringify(a) === JSON.stringify(b);
const isGroup = (value: unknown) => typeof value === "object" && value !== null && !Array.isArray(value);

/** What differs between a form as it was opened and as it is now. */
export function changesOf(opened: object, form: object, parents: string[] = []): Change[] {
  const [before, after] = [opened, form] as Values[];
  return Object.keys({ ...before, ...after }).flatMap((key) => {
    const [path, from, to] = [[...parents, key], before[key], after[key]];
    if (isSame(from, to)) return [];
    if (GROUPS.includes(path[0]) && (isGroup(from) || isGroup(to))) return changesOf(from ?? {}, to ?? {}, path);
    return [{ path, from, to }];
  });
}

const idOf = (item: Item) => (typeof item === "string" ? item : item.id);
const has = (list: readonly Item[], item: Item) => list.some((other) => idOf(other) === idOf(item));

/** A list picked on both sides: what one of them took away goes, what one of them added stays. */
function mergePicked(from: readonly Item[], mine: readonly Item[], theirs: readonly Item[]) {
  const unmoved = [...from.filter((item) => has(mine, item)), ...mine.filter((item) => !has(from, item))];
  // The order is mine only if I moved something.
  const [first, second] = isSame(mine.map(idOf), unmoved.map(idOf)) ? [theirs, mine] : [mine, theirs];
  const all = [...first, ...second.filter((item) => !has(first, item))];
  return all.filter((item) => !has(from, item) || (has(mine, item) && has(theirs, item)));
}

function put(target: unknown, [key, ...rest]: readonly string[], valueOf: (theirs: unknown) => unknown): Values {
  const values = (target ?? {}) as Values;
  return { ...values, [key]: rest.length > 0 ? put(values[key], rest, valueOf) : valueOf(values[key]) };
}

/** The form with these changes put on it, whatever version it shows. */
export const withChanges = <F extends object>(form: F, changes: readonly Change[]): F =>
  changes.reduce<F>((current, { path, from, to }) => {
    const isPicked = PICKED.includes(path[0]);
    return put(current, path, (theirs) => (isPicked ? mergePicked(from as Item[], to as Item[], theirs as Item[]) : to)) as F;
  }, form);

/** The changes made where something else was changed: `newer` has neither what was there nor what is typed here. */
export const clashesWith = (newer: object, changes: readonly Change[]) =>
  changes.filter(({ path, from, to }) => {
    const theirs = path.reduce<unknown>((value, key) => (value as Values | undefined)?.[key], newer);
    return !PICKED.includes(path[0]) && !isSame(theirs, from) && !isSame(theirs, to);
  });
