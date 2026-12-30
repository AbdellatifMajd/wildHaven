/** The button that opens a map goes away: the keyboard stays on the frame that holds it. */
export const stayInFrame = (button: HTMLElement) =>
  button.closest<HTMLElement>(".map-box")?.focus({ preventScroll: true });
