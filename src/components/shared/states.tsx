"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  FileQuestion,
  Inbox,
  SearchX,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { cn } from "@/utils/cn";

type StateProps = {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  role?: "alert" | "status";
};

/** Left-aligned panel: icon, then title, description and action, like the rest of the page. */
function StatePanel({ icon: Icon = Inbox, title, description, action, className, role }: StateProps) {
  return (
    <div
      role={role}
      className={cn(
        "flex items-start gap-3 rounded-md border border-dashed border-border-strong p-4",
        className,
      )}
    >
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-background">
        <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
      </div>
      <div className="min-w-0 pt-0.5">
        <h2 className="text-sm font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-13 text-muted-foreground">{description}</p>}
        {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}

/** The collection is empty. */
export function EmptyState(props: Omit<StateProps, "role">) {
  return <StatePanel {...props} />;
}

/** Search or filters match nothing. */
export function NoResultsState({ onReset }: { onReset: () => void }) {
  const { t } = useTranslation();
  return (
    <StatePanel
      icon={SearchX}
      role="status"
      title={t("states.noResultsTitle")}
      description={t("states.noResultsDescription")}
      action={
        <Button variant="outline" onClick={onReset}>
          {t("actions.resetFilters")}
        </Button>
      }
    />
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <StatePanel
      icon={AlertTriangle}
      role="alert"
      title={title ?? t("states.errorTitle")}
      description={description ?? t("states.errorDescription")}
      action={
        onRetry && (
          <Button variant="outline" onClick={onRetry}>
            {t("actions.retry")}
          </Button>
        )
      }
    />
  );
}

export function ForbiddenState({ title, description }: { title?: string; description?: string }) {
  const { t } = useTranslation();
  return (
    <StatePanel
      icon={ShieldAlert}
      role="alert"
      title={title ?? t("states.forbiddenTitle")}
      description={description ?? t("states.forbiddenDescription")}
    />
  );
}

export function NotFoundState({ backHref, backLabel }: { backHref: string; backLabel: string }) {
  const { t } = useTranslation();
  return (
    <StatePanel
      icon={FileQuestion}
      role="alert"
      title={t("states.notFoundTitle")}
      description={t("states.notFoundDescription")}
      action={
        <Button variant="outline" asChild>
          <Link href={backHref}>{backLabel}</Link>
        </Button>
      }
    />
  );
}

type CollectionStateProps = {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  /** Number of items returned by the API. */
  totalCount: number;
  /** Number of items left after search and filters. */
  filteredCount: number;
  onResetFilters: () => void;
  skeleton: ReactNode;
  empty: ReactNode;
  children: ReactNode;
};

/**
 * Renders the right state for a list page: loading skeleton, error, empty
 * collection, empty search, or the content itself.
 */
export function CollectionState({
  isLoading,
  isError,
  onRetry,
  totalCount,
  filteredCount,
  onResetFilters,
  skeleton,
  empty,
  children,
}: CollectionStateProps) {
  if (isLoading) return skeleton;
  if (isError) return <ErrorState onRetry={onRetry} />;
  if (totalCount === 0) return empty;
  if (filteredCount === 0) return <NoResultsState onReset={onResetFilters} />;
  return children;
}
