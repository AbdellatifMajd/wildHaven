"use client";

import { useState } from "react";

/**
 * State for a dialog acting on one item (delete, details, edit…). The item is
 * kept while the dialog closes so its content does not flash during the exit
 * animation.
 */
export function useDialogTarget<T>() {
  const [target, setTarget] = useState<T | null>(null);
  const [open, setOpen] = useState(false);

  return {
    target,
    open,
    show: (item: T) => {
      setTarget(item);
      setOpen(true);
    },
    close: () => setOpen(false),
    onOpenChange: (next: boolean) => {
      if (!next) setOpen(false);
    },
  };
}
