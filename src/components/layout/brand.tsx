import { Mountain } from "lucide-react";
import { cn } from "@/utils/cn";

/** Wild Haven wordmark. */
export function Brand({ compact = false, subtitle }: { compact?: boolean; subtitle?: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
        <Mountain className="size-4" aria-hidden="true" />
      </span>
      <span className={cn("min-w-0 leading-tight", compact && "sr-only")}>
        <span className="block truncate text-sm font-semibold">Wild Haven</span>
        {subtitle && <span className="block truncate text-xs text-muted-foreground">{subtitle}</span>}
      </span>
    </span>
  );
}
