"use client";

import { useId } from "react";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/utils/cn";

export type SelectOption<V extends string> = { value: V; label: string };

type FilterSelectProps<V extends string> = {
  label: string;
  value: V;
  onValueChange: (value: V) => void;
  options: readonly SelectOption<V>[];
  /** Visually hide the label (it stays available to screen readers). */
  hideLabel?: boolean;
  className?: string;
};

/**
 * Labelled select of the filter bar. Sized to its label on desktop; on phones the
 * selects share each row equally.
 */
export function FilterSelect<V extends string>({
  label,
  value,
  onValueChange,
  options,
  hideLabel = true,
  className,
}: FilterSelectProps<V>) {
  const id = useId();

  const handleChange = (next: string) => {
    const option = options.find((item) => item.value === next);
    if (option) onValueChange(option.value);
  };

  return (
    <div className={cn("flex min-w-0 flex-1 basis-36 flex-col gap-1.5 sm:flex-none", className)}>
      <Label htmlFor={id} className={hideLabel ? "sr-only" : "text-xs text-muted-foreground"}>
        {label}
      </Label>
      <Select value={value} onValueChange={handleChange}>
        <SelectTrigger id={id} className="w-full sm:w-auto sm:min-w-40 sm:max-w-72">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
