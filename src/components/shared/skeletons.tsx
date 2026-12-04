import { Skeleton } from "@/components/ui/skeleton";
import { CARD_GRID } from "./card-grid";

/** Placeholders shaped like the real pages (no text: also used as static shells). */

export function PageHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3" aria-hidden="true">
      <div className="space-y-1.5">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
      <Skeleton className="h-8.5 w-28" />
    </div>
  );
}

export function ToolbarSkeleton() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      <Skeleton className="h-8.5 w-full sm:w-64" />
      <Skeleton className="h-8.5 w-40" />
      <Skeleton className="h-8.5 w-40" />
    </div>
  );
}

export function CardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className={CARD_GRID} aria-busy="true" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-md border">
          <Skeleton className="aspect-video rounded-none" />
          <div className="space-y-2.5 p-3">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex justify-between pt-1">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-5 w-16" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 8, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="overflow-hidden rounded-md border" aria-busy="true" aria-hidden="true">
      <div className="flex h-9 items-center gap-4 border-b px-4">
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton key={index} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex h-12 items-center gap-4 border-b px-4 last:border-0">
          {Array.from({ length: columns }, (_, column) => (
            <Skeleton key={column} className={column === 0 ? "h-4 flex-[2]" : "h-4 flex-1"} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-hidden="true">
      <div className="flex h-10 items-end gap-5 border-b pb-2.5">
        <Skeleton className="h-4 w-16" />
        <Skeleton className="h-4 w-14" />
        <Skeleton className="h-4 w-10" />
      </div>
      {Array.from({ length: 2 }, (_, section) => (
        <div key={section} className="space-y-4 rounded-md border p-4">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-8.5 w-full" />
          <Skeleton className="h-8.5 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ))}
    </div>
  );
}

/** Static shell of the dashboard (same floating inset layout), shown while the client starts. */
export function AdminShellSkeleton() {
  return (
    <div className="flex h-dvh overflow-hidden bg-app" aria-busy="true">
      <div className="hidden w-14 shrink-0 flex-col gap-2 px-3 py-2 md:flex lg:w-58" aria-hidden="true">
        <div className="flex h-13 items-center px-0.5">
          <Skeleton className="size-7 bg-selected" />
        </div>
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className="h-8 w-full bg-selected/70" />
        ))}
      </div>
      <div className="flex min-w-0 flex-1 flex-col md:py-2 md:pr-2">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background md:rounded-md md:border">
          <div className="flex h-13 shrink-0 items-center justify-between border-b px-4" aria-hidden="true">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="size-7 rounded-full" />
          </div>
          <div className="flex flex-col gap-4 px-4 pt-4 sm:px-6 sm:pt-5">
            <PageHeaderSkeleton />
            <ToolbarSkeleton />
            <CardGridSkeleton count={4} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function LoginSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-app p-4" aria-busy="true">
      <div className="w-full max-w-sm space-y-4 rounded-md border bg-background p-6" aria-hidden="true">
        <Skeleton className="size-7" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-8.5 w-full" />
        <Skeleton className="h-8.5 w-full" />
        <Skeleton className="h-8.5 w-full" />
      </div>
    </div>
  );
}
