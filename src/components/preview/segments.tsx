"use client";

import { useId } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/utils/cn";

type Segment<V extends string> = { value: V; label: string; icon?: LucideIcon; lang?: string };

/** A choice between a few things, side by side: radio buttons, so the arrow keys work. */
export function Segments<V extends string>({
  label,
  segments,
  value,
  onChange,
}: {
  label: string;
  segments: readonly Segment<V>[];
  value: V;
  onChange: (value: V) => void;
}) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">{label}</legend>
      <div className="flex max-w-full rounded-md border bg-muted p-0.5">
        {segments.map(({ value: segment, label: text, icon: Icon, lang }) => (
          <label
            key={segment}
            className={cn(
              "relative flex min-h-7 cursor-pointer items-center gap-1.5 rounded-sm border border-transparent px-2.5 text-13 font-medium text-foreground-secondary transition-colors duration-150 hover:text-foreground has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40 touch:min-h-11",
              segment === value && "border-border bg-background text-foreground",
            )}
          >
            <input
              type="radio"
              name={name}
              value={segment}
              checked={segment === value}
              onChange={() => onChange(segment)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            {Icon && <Icon className="size-4" aria-hidden="true" />}
            <span lang={lang}>{text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
