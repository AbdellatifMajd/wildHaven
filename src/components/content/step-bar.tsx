"use client";

import { ChevronLeft, ChevronRight, CircleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

export type FormStep<S extends string> = {
  id: S;
  label: string;
  /** Fields to correct in this step: said with words, not only with a colour. */
  problems?: number;
};

export type StepBarProps<S extends string> = {
  /** What the steps belong to, for screen readers. */
  label: string;
  steps: readonly FormStep<S>[];
  value: S;
  onChange: (step: S) => void;
};

/**
 * The steps of a long form, all open at any time and in any order: numbered on a computer,
 * "Étape 2 sur 3 · Le parcours" between two arrows on a phone.
 */
export function StepBar<S extends string>(props: StepBarProps<S>) {
  return (
    <nav aria-label={props.label} className="step-bar -mx-(--page-px) border-b bg-background px-(--page-px) md:sticky md:top-0 md:z-10">
      <PhoneSteps {...props} />
      <ComputerSteps {...props} />
    </nav>
  );
}

function ComputerSteps<S extends string>({ steps, value, onChange }: StepBarProps<S>) {
  return (
    <ol className="hidden gap-6 md:flex">
      {steps.map(({ id, label, problems }, index) => (
        <li key={id}>
          <button
            type="button"
            aria-current={id === value ? "step" : undefined}
            onClick={() => onChange(id)}
            className={cn(
              "-mb-px flex min-h-11 items-center gap-2 rounded-t-sm border-b-2 border-transparent text-13 font-medium text-foreground-secondary transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-inset",
              id === value && "border-foreground text-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-5.5 shrink-0 items-center justify-center rounded-full border text-xs tabular-nums",
                id === value && "border-foreground bg-foreground text-background",
              )}
            >
              {index + 1}
            </span>
            {label}
            <StepProblems count={problems} />
          </button>
        </li>
      ))}
    </ol>
  );
}

function PhoneSteps<S extends string>({ steps, value, onChange }: StepBarProps<S>) {
  const { t } = useTranslation("content");
  const index = steps.findIndex(({ id }) => id === value);
  const others = steps.filter(({ id, problems }) => id !== value && problems);

  return (
    <div className="pb-2 md:hidden">
      <div className="flex items-center gap-2">
        <StepArrow step={steps[index - 1]} direction="previous" onChange={onChange} />
        <p aria-current="step" className="grid min-w-0 flex-1 justify-items-center text-center text-13 leading-tight">
          <span className="text-xs text-muted-foreground">{t("steps.position", { number: index + 1, total: steps.length })}</span>
          <span className="font-semibold">{steps[index]?.label}</span>
          <StepProblems count={steps[index]?.problems} />
        </p>
        <StepArrow step={steps[index + 1]} direction="next" onChange={onChange} />
      </div>
      {others.map(({ id, label, problems }) => (
        <button
          key={id}
          type="button"
          onClick={() => onChange(id)}
          className="mx-auto flex min-h-11 items-center gap-1.5 rounded-sm px-2 text-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          <StepProblems count={problems} />
          <span className="text-foreground-secondary">{label}</span>
        </button>
      ))}
    </div>
  );
}

function StepArrow<S extends string>({
  step,
  direction,
  onChange,
}: {
  step?: FormStep<S>;
  direction: "previous" | "next";
  onChange: (step: S) => void;
}) {
  const { t } = useTranslation("content");
  const Icon = direction === "previous" ? ChevronLeft : ChevronRight;
  if (!step) return <span className="size-11" />;
  return (
    <Button type="button" variant="outline" size="icon" aria-label={t(`steps.${direction}`, { label: step.label })} onClick={() => onChange(step.id)}>
      <Icon aria-hidden="true" />
    </Button>
  );
}

function StepProblems({ count }: { count?: number }) {
  const { t } = useTranslation("content");
  if (!count) return null;
  return (
    <span className="flex items-center gap-1 text-xs font-medium text-destructive">
      <CircleAlert className="size-3.5" aria-hidden="true" />
      {t("steps.problems", { count })}
    </span>
  );
}
