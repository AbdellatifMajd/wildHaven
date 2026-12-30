import { useSyncExternalStore } from "react";

/**
 * What follows "?" in the address of the booking page: the trip and its option. The page is static, so
 * this is read in the browser, each time the page is shown. (`useSearchParams` would make the server
 * write the form again at every visit.)
 */
let search: string | null = null;
const listeners = new Set<() => void>();

function read() {
  search = window.location.search;
  for (const tell of listeners) tell();
}

/** React calls this when the page is shown, the first time or again: the browser then has its address. */
function subscribe(tell: () => void) {
  listeners.add(tell);
  read();
  return () => {
    listeners.delete(tell);
  };
}

/** Null until it is known. */
export const useBookingSearch = () =>
  useSyncExternalStore(
    subscribe,
    () => search,
    () => null,
  );

/** Keeps what is chosen in the address: it survives a change of language, and can be shared. */
export function writeBookingSearch(choice: Record<string, string>) {
  const query = new URLSearchParams(choice).toString();
  window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  read();
}
