"use client";

import type { CSSProperties } from "react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Neutral toasts: colour only on the icon, which carries the meaning (success, error…). */
const NEUTRAL_TOAST = {
  "--normal-bg": "var(--popover)",
  "--normal-text": "var(--popover-foreground)",
  "--normal-border": "var(--border)",
  "--border-radius": "6px",
} as CSSProperties;

function Toaster({ closeLabel, ...props }: ToasterProps & { closeLabel?: string }) {
  return (
    <Sonner
      theme="light"
      position="top-right"
      closeButton
      style={NEUTRAL_TOAST}
      toastOptions={{
        classNames: {
          toast: "font-sans text-13 shadow-popover",
          success: "[&_[data-icon]]:text-success",
          error: "[&_[data-icon]]:text-destructive",
          warning: "[&_[data-icon]]:text-warning",
        },
        closeButtonAriaLabel: closeLabel,
      }}
      {...props}
    />
  );
}

export { Toaster };
