"use client";

import { useRef } from "react";

/** What has the focus. The item of a menu goes away with its menu: the button of the menu, then. */
function focusedElement() {
  const element = document.activeElement;
  const menu = element?.closest('[role="menu"]');
  return menu ? document.getElementById(menu.getAttribute("aria-labelledby") ?? "") : element;
}

/** The window still open under the one that closes, else the page. */
function panelUnderneath() {
  const panels = '#main-content, [role="dialog"][data-state="open"]';
  return [...document.querySelectorAll(panels)].at(-1);
}

/** Put on purpose while the dialog was closing: a field to correct, the next dialog. */
function isFocusTaken() {
  const element = document.activeElement;
  return element !== document.body && element !== panelUnderneath();
}

/** False when the element is gone, hidden or disabled. */
function takesFocus(element: Element | null | undefined) {
  if (!(element instanceof HTMLElement) || element === document.body) return false;
  element.focus();
  return document.activeElement === element;
}

/**
 * Gives the focus back when a dialog closes: to what had it or, when that is gone (a line just
 * deleted), to what is under the dialog. Radix only does it for a dialog with its own trigger:
 * the others would leave the keyboard at the top of the page. The props go on the content of the
 * dialog, whose own `onOpenAutoFocus` is given here.
 */
export function useReturnFocus(onOpenAutoFocus?: (event: Event) => void) {
  const opener = useRef<Element | null>(null);
  return {
    onOpenAutoFocus(event: Event) {
      opener.current = focusedElement();
      onOpenAutoFocus?.(event);
    },
    onCloseAutoFocus(event: Event) {
      if (isFocusTaken() || takesFocus(opener.current) || takesFocus(panelUnderneath())) event.preventDefault();
    },
  };
}
