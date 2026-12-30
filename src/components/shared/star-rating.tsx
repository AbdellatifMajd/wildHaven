"use client";

import { useRef, type KeyboardEvent } from "react";
import { Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/cn";

const STARS = [1, 2, 3, 4, 5] as const;

/** Read-only rating out of five. */
export function StarRating({ value, className }: { value: number; className?: string }) {
  const { t } = useTranslation();
  return (
    <span
      role="img"
      aria-label={t("rating.value", { value })}
      className={cn("inline-flex items-center gap-0.5", className)}
    >
      {STARS.map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={cn("size-3.5", star <= value ? "fill-foreground text-foreground" : "text-border-strong")}
        />
      ))}
    </span>
  );
}

type RatingInputProps = {
  id: string;
  value: number;
  onChange: (value: number) => void;
  invalid?: boolean;
  describedBy?: string;
};

/** Accessible 1–5 rating picker (radio group with arrow-key navigation). */
export function RatingInput({ id, value, onChange, invalid, describedBy }: RatingInputProps) {
  const { t } = useTranslation();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const select = (next: number) => {
    const clamped = Math.min(5, Math.max(1, next));
    onChange(clamped);
    buttons.current[clamped - 1]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      select((value || 0) + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      select((value || 2) - 1);
    }
  };

  return (
    <div
      id={id}
      role="radiogroup"
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}
      className="flex w-fit items-center gap-1"
      onKeyDown={handleKeyDown}
    >
      {STARS.map((star) => (
        <button
          key={star}
          ref={(element) => {
            buttons.current[star - 1] = element;
          }}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={t("rating.option", { count: star })}
          tabIndex={value === star || (value === 0 && star === 1) ? 0 : -1}
          onClick={() => onChange(star)}
          className="flex items-center justify-center rounded-sm p-1 touch:size-11 transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <Star
            aria-hidden="true"
            className={cn("size-5", star <= value ? "fill-foreground text-foreground" : "text-border-strong")}
          />
        </button>
      ))}
    </div>
  );
}
