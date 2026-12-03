"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

/** Global toast container (light theme, top-right). */
function Toaster({ closeLabel, ...props }: ToasterProps & { closeLabel?: string }) {
  return (
    <Sonner
      theme="light"
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        classNames: { toast: "font-sans text-sm" },
        closeButtonAriaLabel: closeLabel,
      }}
      {...props}
    />
  );
}

export { Toaster };
