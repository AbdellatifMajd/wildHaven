"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export type FoldedSectionProps = {
  title: string;
  /** What it is for, readable while it is closed. */
  hint?: string;
  /** Items already filled in, written next to the title. A section that holds something opens by itself. */
  count?: number;
  /** Open at first, whatever it holds. */
  defaultOpen?: boolean;
  /** Level of its title: `h3` inside a block that has its own title. */
  heading?: "h2" | "h3";
  children: ReactNode;
};

/**
 * Optional fields, folded: a native <details>, whose content always exists in the page. A
 * field inside is shown with `element.closest("details")` and `open = true`.
 */
export function FoldedSection({ title, hint, count = 0, defaultOpen = false, heading: Heading = "h2", children }: FoldedSectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen || count > 0);
  const [lastCount, setLastCount] = useState(count);

  // Filled from elsewhere (another language, a copy that is restored). It never closes by itself.
  if (count !== lastCount) {
    setLastCount(count);
    if (lastCount === 0) setIsOpen(true);
  }

  return (
    <details open={isOpen} onToggle={(event) => setIsOpen(event.currentTarget.open)} className="group rounded-md border">
      <summary className="flex min-h-11 cursor-pointer list-none items-start gap-3 rounded-md px-4 py-3 transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <Heading className="text-15 font-semibold">
            {title}
            {count > 0 && <span className="font-normal text-foreground-secondary"> ({count})</span>}
          </Heading>
          {hint && <span className="mt-0.5 block text-13 text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="@container grid grid-cols-1 gap-4 px-4 pt-1 pb-4">{children}</div>
    </details>
  );
}
