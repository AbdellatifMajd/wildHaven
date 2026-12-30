"use client";

import type { ComponentProps } from "react";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/utils/cn";

type GrowingTextareaProps = Omit<ComponentProps<typeof Textarea>, "value" | "rows"> & {
  value: string;
  /** Lines shown while the text is short. */
  minRows?: number;
};

/** Text area always as high as its text: nothing to resize, nothing hidden (see `.growing-text` in globals.css). */
export function GrowingTextarea({ value, minRows = 3, className, style, ...props }: GrowingTextareaProps) {
  return (
    <div className="growing-text" data-text={value}>
      <Textarea
        {...props}
        value={value}
        rows={minRows}
        className={cn("resize-none", className)}
        style={{ minHeight: `calc(${minRows}lh + 1.125rem)`, ...style }}
      />
    </div>
  );
}
