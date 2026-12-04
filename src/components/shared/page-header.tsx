import type { ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  description?: string;
  actions?: ReactNode;
};

/**
 * Page title row: title and description on the left, primary action on the right,
 * on the same line. The text block shrinks first (the description wraps), so the
 * action only moves under the title when it cannot fit at all.
 */
export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-22 font-semibold">{title}</h1>
        {description && <p className="mt-0.5 text-13 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}
