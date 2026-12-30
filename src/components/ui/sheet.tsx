"use client";

import * as React from "react";
import { Dialog as SheetPrimitive } from "radix-ui";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { cn } from "@/utils/cn";
import { PanelCloseButton } from "./dialog";
import { MODAL_ANIMATION, MODAL_OVERLAY } from "./layers";

function Sheet(props: React.ComponentProps<typeof SheetPrimitive.Root>) {
  return <SheetPrimitive.Root data-slot="sheet" {...props} />;
}

/** Side panel on the modal layer, opaque, with the overlay as a separate layer. */
function SheetContent({
  className,
  children,
  side = "left",
  closeLabel,
  onOpenAutoFocus,
  ...props
}: React.ComponentProps<typeof SheetPrimitive.Content> & {
  side?: "left" | "right";
  closeLabel?: string;
}) {
  const returnFocus = useReturnFocus(onOpenAutoFocus);

  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Overlay className={cn(MODAL_OVERLAY, MODAL_ANIMATION)} />
      <SheetPrimitive.Content
        data-slot="sheet-content"
        className={cn(
          "fixed inset-y-0 z-50 flex h-full w-72 max-w-[85vw] flex-col bg-background shadow-dialog outline-none",
          "duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out",
          side === "left" &&
            "left-0 border-r data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
          side === "right" &&
            "right-0 border-l data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right",
          className,
        )}
        {...returnFocus}
        {...props}
      >
        {children}
        <PanelCloseButton label={closeLabel} />
      </SheetPrimitive.Content>
    </SheetPrimitive.Portal>
  );
}

const SheetTitle = SheetPrimitive.Title;
const SheetDescription = SheetPrimitive.Description;

export { Sheet, SheetContent, SheetDescription, SheetTitle };
