"use client";

import { useRef, useState } from "react";

/** `all` once the row at `from` goes to `to` among the rows `shown`: the others keep their order. */
export function moveAmong(all: readonly string[], shown: readonly string[], from: number, to: number) {
  const others = all.filter((id) => id !== shown[from]);
  return others.toSpliced(others.indexOf(shown[to]) + (to > from ? 1 : 0), 0, shown[from]);
}

/**
 * A list in the order of the site, that the person changes. A move is shown at once and saved
 * behind; those made meanwhile are saved together. `save` says whether the order was accepted:
 * after a refusal, the one that is stored comes back.
 */
export function useOrder<T extends { id: string }>(items: readonly T[], save: (ids: string[]) => Promise<boolean>) {
  const [ids, setIds] = useState<readonly string[] | null>(null);
  const waiting = useRef<string[] | null>(null);
  const isSaving = useRef(false);

  const ordered = ids ? items.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : items;

  const saveInTurn = async () => {
    isSaving.current = true;
    let isAccepted = true;
    while (isAccepted && waiting.current) {
      const next = waiting.current;
      waiting.current = null;
      isAccepted = await save(next);
    }
    waiting.current = null;
    isSaving.current = false;
    setIds(null);
  };

  /** Moves a row among those `shown`, a part of the list or all of it. */
  const move = (shown: readonly string[], from: number, to: number) => {
    const next = moveAmong(ordered.map(({ id }) => id), shown, from, to);
    setIds(next);
    waiting.current = next;
    if (!isSaving.current) void saveInTurn();
  };

  return { ordered, move };
}
