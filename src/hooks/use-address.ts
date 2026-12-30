"use client";

import { useSearchParams } from "next/navigation";

/** Mark, in the history of the browser, of the step added by `open`. */
const OPENED = "opened";

function addressWith(name: string, value: string | null) {
  const params = new URLSearchParams(window.location.search);
  if (value === null) params.delete(name);
  else params.set(name, value);
  const query = params.toString();
  return query ? `?${query}` : window.location.pathname;
}

const replace = (name: string, value: string | null) => window.history.replaceState(null, "", addressWith(name, value));

/** A filter kept in the address (?status=PENDING), null without one: a link and a reload show the same list. */
export function useFilterInAddress(name: string) {
  const value = useSearchParams().get(name);
  return [value, (next: string | null) => replace(name, next)] as const;
}

/** The item whose window is open, kept in the address (?booking=…): a link opens it, "Back" closes it. */
export function useOpenedInAddress(name: string) {
  const id = useSearchParams().get(name);

  const open = (next: string) => window.history.pushState({ [OPENED]: true }, "", addressWith(name, next));
  const close = () => {
    const { state } = window.history;
    if (!state?.[OPENED]) return replace(name, null);
    // The mark goes first: asked twice, this must not go back twice.
    window.history.replaceState({ ...state, [OPENED]: false }, "");
    window.history.back();
  };
  return { id, open, close };
}
