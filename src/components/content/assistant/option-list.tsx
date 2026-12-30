"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/utils/cn";

export type Option<V extends string> = { value: V; label: ReactNode; hint?: string };

type OptionListProps<V extends string> = {
  type: "radio" | "checkbox";
  label: string;
  hint?: string;
  options: readonly Option<V>[];
  chosen: readonly V[];
  /** Nothing more can be ticked. */
  isFull?: boolean;
  onToggle: (value: V, isChosen: boolean) => void;
};

/** Every answer visible at once: one to choose, or several to tick. */
export function OptionList<V extends string>({ type, label, hint, options, chosen, isFull = false, onToggle }: OptionListProps<V>) {
  const name = useId();
  return (
    <fieldset className="grid min-w-0 grid-cols-1 gap-1.5" aria-describedby={hint ? `${name}-hint` : undefined}>
      <legend className="mb-1.5 text-13 font-medium">{label}</legend>
      {hint && (
        <p id={`${name}-hint`} className="text-13 text-foreground-secondary">
          {hint}
        </p>
      )}
      <div className="divide-y rounded-md border">
        {options.map(({ value, label: text, hint: more }) => (
          <label
            key={value}
            className={cn(
              "flex min-h-11 cursor-pointer gap-3 px-3 py-3 text-13 transition-colors duration-150 first:rounded-t-md last:rounded-b-md hover:bg-muted has-focus-visible:relative has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40 has-disabled:cursor-not-allowed has-disabled:opacity-50",
              more ? "items-start" : "items-center",
            )}
          >
            <input
              type={type}
              name={name}
              checked={chosen.includes(value)}
              disabled={isFull && !chosen.includes(value)}
              onChange={(event) => onToggle(value, event.target.checked)}
              className={cn("size-4 shrink-0 cursor-[inherit] accent-foreground outline-none", more && "mt-0.5")}
            />
            <span className="min-w-0">
              <span className="font-medium">{text}</span>
              {more && <span className="block text-foreground-secondary">{more}</span>}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
