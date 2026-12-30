"use client";

import type { ReactNode } from "react";
import { FormField } from "@/components/shared/form-field";
import { cn } from "@/utils/cn";
import { fieldA11y } from "@/utils/validation";

export type RadioOption<V extends string | number> = { value: V; label: string; description?: string };

type RadioOptionsProps<V extends string | number> = {
  id: string;
  label: string;
  hint?: ReactNode;
  error?: string;
  options: readonly RadioOption<V>[];
  /** Null: nothing is chosen. */
  value: V | null;
  onChange: (value: V) => void;
  /** Cards side by side, instead of one list. */
  areCards?: boolean;
};

/** A choice where every answer is visible at once: radio buttons, so the arrow keys work. */
export function RadioOptions<V extends string | number>({ id, label, hint, error, options, value, onChange, areCards }: RadioOptionsProps<V>) {
  return (
    <FormField id={id} label={label} labelFor={null} hint={hint} error={error}>
      <div
        role="radiogroup"
        tabIndex={-1}
        aria-labelledby={`${id}-label`}
        {...fieldA11y(id, { error, hint: !!hint })}
        className={cn("grid outline-none", areCards ? "gap-3 sm:grid-cols-2" : "divide-y rounded-md border")}
      >
        {options.map((option) => (
          <Option key={option.value} group={id} option={option} isChosen={option.value === value} isCard={areCards} onChoose={() => onChange(option.value)} />
        ))}
      </div>
    </FormField>
  );
}

type OptionProps<V extends string | number> = {
  group: string;
  option: RadioOption<V>;
  isChosen: boolean;
  isCard?: boolean;
  onChoose: () => void;
};

function Option<V extends string | number>({ group, option, isChosen, isCard, onChoose }: OptionProps<V>) {
  return (
    <label
      className={cn(
        "flex min-h-11 cursor-pointer items-start gap-3 px-3 py-3 text-13 transition-colors duration-150 hover:bg-muted has-focus-visible:relative has-focus-visible:ring-[3px] has-focus-visible:ring-ring/40",
        isCard ? "rounded-md border px-4 has-focus-visible:border-ring" : "first:rounded-t-md last:rounded-b-md",
        isCard && isChosen && "border-foreground bg-muted",
      )}
    >
      <input
        type="radio"
        name={group}
        checked={isChosen}
        onChange={onChoose}
        className="mt-0.5 size-4 shrink-0 cursor-pointer accent-foreground outline-none"
      />
      <span className="min-w-0">
        <span className="font-medium">{option.label}</span>
        {option.description && <span className="block text-foreground-secondary">{option.description}</span>}
      </span>
    </label>
  );
}
