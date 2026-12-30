"use client";

import { useEffect, useState } from "react";
import { createCopyWriter, readCopies, removeCopy } from "./draft-copy";
import type { FormSession } from "./use-form-session";

const storage = () => window.localStorage;

/**
 * Keeps in this browser what is being typed, so that an expired session or a closed tab loses
 * nothing: only what was changed, which can be put back on whatever is stored by then. `kept` is
 * the copy of an earlier visit: it stays, beside what is typed now, until somebody answers
 * (`DraftCopyNotice`). Once saved, or put back as it was, a form leaves no copy.
 *
 * `key`: what is being written, "experience:<id>", "guide:new"… Change its beginning when a value
 * of the form takes another shape.
 */
export function useDraftCopy(key: string, { saved, typed, hasAll, putBack }: FormSession) {
  const [writer] = useState(() => createCopyWriter(storage, key));
  /** The oldest first: put back in this order, the last text typed wins. */
  const [waiting, setWaiting] = useState(() => readCopies(storage, key, hasAll));
  const [kept] = waiting;
  const version = saved?.updatedAt ?? "";

  useEffect(() => writer.write(version, typed), [writer, version, typed]);

  // The session expired, the page is left or the tab is closed: the last second of typing is not lost.
  useEffect(() => {
    window.addEventListener("pagehide", writer.flush);
    return () => {
      window.removeEventListener("pagehide", writer.flush);
      writer.flush();
    };
  }, [writer]);

  const forget = () => {
    if (kept) removeCopy(storage, kept);
    setWaiting(waiting.slice(1));
  };

  return {
    kept,
    /** The page was saved since this copy was made. */
    isOld: !!kept && kept.version !== version,
    forget,
    restore: () => {
      if (kept) putBack(kept.changes);
      forget();
    },
    /** What was typed has just been saved as a new page, with a form of its own. */
    drop: writer.drop,
  };
}

export type KeptCopy = ReturnType<typeof useDraftCopy>;
