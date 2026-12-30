/**
 * The visitor's refusal to be counted (button of /privacy). It is the only thing that the
 * measure of the audience keeps in the browser.
 */
const KEY = "no-count";
const CHANGED = "audience-choice";

/** A browser that keeps nothing could not remember a refusal: its visitor is not counted. */
export function isRefused() {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return true;
  }
}

export function setRefused(refused: boolean) {
  try {
    if (refused) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Already refused, see above.
  }
  window.dispatchEvent(new Event(CHANGED));
}

export function onChoice(listener: () => void) {
  window.addEventListener(CHANGED, listener);
  return () => window.removeEventListener(CHANGED, listener);
}

/** "Do Not Track" and "Global Privacy Control", set in the browser. */
export const hasRefusalSignal = () =>
  navigator.doNotTrack === "1" || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
