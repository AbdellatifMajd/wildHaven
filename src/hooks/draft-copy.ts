import type { Change } from "./form-changes";

/**
 * Copies of what is being typed, kept in this browser only: an expired session or a closed tab
 * loses nothing. Without React, so that it can be tested.
 */

/** What was typed in one visit. `version`: date of the save it started from; `savedAt`: when it was typed. */
type Typing = { version: string; savedAt: string; changes: Change[] };
/** `name`: its own place in the storage. Two tabs open on the same page never write over each other. */
export type DraftCopy = Typing & { name: string };

type DraftStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const PREFIX = "wildhaven.draft.";
/** At most one write in this time (ms). */
const INTERVAL = 1000;

/** The storage can be unavailable (privacy mode) or full: nobody is stopped from working for that. */
function attempt<R>(action: () => R): R | null {
  try {
    return action();
  } catch {
    return null;
  }
}

/** A file cannot be kept: the photos stay as they were saved. */
const PHOTOS: readonly string[] = ["gallery", "imagePosition", "ogImage", "cover", "photo", "mealsImage"];
/** The id of a saved photo is its address; the text of another one would have no photo to go to. */
const isOfNewPhoto = ([root, id]: readonly string[]) => root === "alts" && !id.includes("/");

/** What can be kept of these changes. */
export const keepable = (changes: readonly Change[]) => changes.filter(({ path }) => !PHOTOS.includes(path[0]) && !isOfNewPhoto(path));

const isTyping = (value: unknown): value is Typing =>
  typeof value === "object" && value !== null && "version" in value && "savedAt" in value && "changes" in value && Array.isArray(value.changes);

const namesIn = (storage: () => DraftStorage, start: string) =>
  attempt(() => Object.keys(storage()).filter((name) => name.startsWith(start))) ?? [];

export const removeCopy = (storage: () => DraftStorage, { name }: DraftCopy) => void attempt(() => storage().removeItem(name));

/** The copies that other visits left for `key`, the oldest first. One that was saved in the end (`isSaved`) goes away. */
export function readCopies(storage: () => DraftStorage, key: string, isSaved: (changes: readonly Change[]) => boolean): DraftCopy[] {
  const copies = namesIn(storage, `${PREFIX}${key}#`).flatMap((name) => {
    const typing: unknown = attempt(() => JSON.parse(storage().getItem(name) ?? "null"));
    return isTyping(typing) ? [{ ...typing, name }] : [];
  });
  for (const copy of copies) if (isSaved(copy.changes)) removeCopy(storage, copy);
  return copies.filter(({ changes }) => !isSaved(changes)).sort((a, b) => Date.parse(a.savedAt) - Date.parse(b.savedAt));
}

/** Writes the copy of one visit: the first change at once, then at most one write a second. */
export function createCopyWriter(storage: () => DraftStorage, key: string, now: () => number = Date.now) {
  let name = "";
  let pending: (() => void) | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastWrite = -Infinity;

  const cancel = () => {
    clearTimeout(timer);
    timer = undefined;
    pending = null;
  };

  /** Writes what still waits: the page is about to go away. */
  const flush = () => {
    const write = pending;
    cancel();
    if (!write) return;
    lastWrite = now();
    attempt(write);
  };

  return {
    flush,
    /** `typed` is only called when it is time to write. Once nothing is typed, no copy stays. */
    write(version: string, typed: () => readonly Change[]) {
      pending = () => {
        const changes = keepable(typed());
        if (changes.length === 0) return storage().removeItem(name);
        name ||= `${PREFIX}${key}#${crypto.randomUUID()}`;
        storage().setItem(name, JSON.stringify({ version, savedAt: new Date(now()).toISOString(), changes } satisfies Typing));
      };
      timer ??= setTimeout(flush, Math.max(0, lastWrite + INTERVAL - now()));
    },
    drop() {
      cancel();
      attempt(() => storage().removeItem(name));
    },
  };
}

/** Whether something typed is kept in this browser: what to tell a person whose session has expired. */
export const hasCopies = () => namesIn(() => window.localStorage, PREFIX).length > 0;
