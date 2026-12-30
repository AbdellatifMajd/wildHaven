"use client";

import { ArrowRight, Check, CircleAlert, Lightbulb, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/cn";

export type CheckItem = {
  key: string;
  label: string;
  /** The page cannot be published without it; otherwise it is advice. */
  isRequired: boolean;
  isDone: boolean;
  /** Opens the field to fix. */
  onFix?: () => void;
};

/** What the page still needs before it is published, then what would make it better. */
export function CheckList({ items }: { items: readonly CheckItem[] }) {
  const { t } = useTranslation("content");
  const needed = items.filter(({ isRequired }) => isRequired);
  const missing = needed.filter(({ isDone }) => !isDone);
  const advice = items.filter(({ isRequired, isDone }) => !isRequired && !isDone);
  const followed = items.filter(({ isRequired, isDone }) => !isRequired && isDone);

  return (
    <div className="grid grid-cols-1 gap-5">
      {needed.length > 0 && (
        <section className="grid grid-cols-1 gap-2">
          <h3 className="text-13 font-semibold">{t("checks.needed")}</h3>
          <p role="status" className="text-13 text-foreground-secondary">
            {missing.length > 0 ? t("checks.missing", { count: missing.length }) : t("checks.ready")}
          </p>
          <Lines items={[...missing, ...needed.filter(({ isDone }) => isDone)]} icon={CircleAlert} />
        </section>
      )}
      {advice.length + followed.length > 0 && (
        <section className="grid grid-cols-1 gap-2">
          <h3 className="text-13 font-semibold">{t("checks.advice")}</h3>
          <p className="text-13 text-foreground-secondary">{t("checks.adviceHint")}</p>
          <Lines items={advice} icon={Lightbulb} />
          {followed.length > 0 && (
            <details className="text-13">
              <summary className="w-fit cursor-pointer rounded-sm py-1 touch:py-3 text-foreground-secondary outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40">
                {t("checks.doneAdvice", { count: followed.length })}
              </summary>
              <div className="pt-1">
                <Lines items={followed} icon={Lightbulb} />
              </div>
            </details>
          )}
        </section>
      )}
    </div>
  );
}

/** Lines still to do have the icon of their list; a line that is done has a tick, and its words are quiet. */
function Lines({ items, icon }: { items: readonly CheckItem[]; icon: LucideIcon }) {
  if (items.length === 0) return null;
  return (
    <ul className="divide-y rounded-md border">
      {items.map((item) => (
        <li key={item.key}>
          <Line item={item} icon={item.isDone ? Check : icon} />
        </li>
      ))}
    </ul>
  );
}

function Line({ item: { label, isRequired, isDone, onFix }, icon: Icon }: { item: CheckItem; icon: LucideIcon }) {
  const { t } = useTranslation("content");
  const content = (
    <>
      <Icon className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground", isRequired && !isDone && "text-destructive")} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        {(isRequired || isDone) && (
          <span className={cn("mr-1.5 font-medium", isRequired && !isDone ? "text-destructive" : "text-muted-foreground")}>
            {t(isDone ? "checks.done" : "checks.toDo")}
          </span>
        )}
        <span className={cn(isDone && "text-muted-foreground")}>{label}</span>
      </span>
    </>
  );

  const className = "flex w-full items-start gap-2.5 px-3 py-2.5 text-left text-13";
  if (!onFix || isDone) return <p className={className}>{content}</p>;
  return (
    <button
      type="button"
      onClick={onFix}
      className={cn(className, "min-h-11 transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-inset")}
    >
      {content}
      <span className="flex shrink-0 items-center gap-1 font-medium">
        <span className="max-sm:sr-only">{t("checks.open")}</span>
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </span>
    </button>
  );
}
