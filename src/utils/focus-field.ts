/** Brings a control to the screen and gives it the focus. The folded sections around it open. */
export function focusField(id: string) {
  const element = document.getElementById(id);
  if (!element) return;
  for (let fold = element.closest("details"); fold; fold = fold.parentElement?.closest("details") ?? null) fold.open = true;
  element.scrollIntoView({ block: "center" });
  element.focus({ preventScroll: true });
}

/** Id of the closest control on the screen: "texts.fr.faq.2.answer", then "texts.fr.faq.2", "texts.fr.faq". */
export function closestId(fieldId: (path: string) => string, path: string) {
  const parts = path.split(".");
  const ids = parts.map((_, index) => fieldId(parts.slice(0, parts.length - index).join(".")));
  return ids.find((id) => document.getElementById(id)) ?? ids[0];
}

/** What had the focus goes away: the keyboard goes on from the top of the page. */
export const focusPage = () => document.getElementById("main-content")?.focus({ preventScroll: true });
