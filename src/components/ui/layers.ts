/*
 * Layer strategy shared by every overlay component (documented in globals.css):
 * - modal layer (z-50): the overlay and the panel are two sibling layers of one portal,
 *   so the panel never inherits the overlay's opacity;
 * - floating layer (z-60): menus, lists, popovers and tooltips, always above a modal
 *   that opened them.
 * Every surface is opaque; the only semi-transparent colour is the overlay itself.
 */

export const MODAL_OVERLAY = "fixed inset-0 z-50 bg-overlay";

export const MODAL_ANIMATION =
  "duration-150 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0";

export const MODAL_PANEL =
  "fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-md border bg-background text-foreground shadow-dialog outline-none data-[state=open]:zoom-in-98 data-[state=closed]:zoom-out-98";

export const FLOATING_PANEL =
  "z-60 rounded-md border bg-popover text-popover-foreground shadow-popover duration-100 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0";
