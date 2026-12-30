"use client";

import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { ErrorState } from "@/components/shared/states";
import { Skeleton } from "@/components/ui/skeleton";

/** A line of a panel: the whole of it is the link. */
export const ROW =
  "flex items-center gap-3 px-4 py-2.5 text-13 transition-colors duration-150 outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-inset touch:min-h-11";

export const RowArrow = () => <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />;

type Query = { isLoading: boolean; isError: boolean; refetch: () => unknown };

/** The lines of a panel, or why they are not there. */
export function Rows({ query: { isLoading, isError, refetch }, children }: { query: Query; children: ReactNode }) {
  if (isLoading) {
    return (
      <div className="space-y-3 p-4" aria-busy="true">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    );
  }
  if (isError) {
    return (
      <div className="p-4">
        <ErrorState onRetry={() => void refetch()} />
      </div>
    );
  }
  return children;
}
