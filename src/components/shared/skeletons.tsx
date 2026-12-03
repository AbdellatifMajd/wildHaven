import { Skeleton } from "@/components/ui/skeleton";

/** Placeholders shaped like the real pages (no text: also used as static shells). */

export function PageHeaderSkeleton() {
  return (
    <div className="flex items-start justify-between gap-4" aria-hidden="true">
      <div className="space-y-2">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <Skeleton className="h-9 w-36" />
    </div>
  );
}

export function ToolbarSkeleton() {
  return (
    <div className="flex flex-wrap gap-2" aria-hidden="true">
      <Skeleton className="h-9 w-full sm:w-72" />
      <Skeleton className="h-9 w-40" />
      <Skeleton className="h-9 w-40" />
    </div>
  );
}

export function CardGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
      aria-busy="true"
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="overflow-hidden rounded-lg border bg-card">
          <Skeleton className="aspect-[4/3] rounded-none" />
          <div className="space-y-3 p-4">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
            <div className="flex justify-between pt-2">
              <Skeleton className="h-5 w-20" />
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
    <div className="overflow-hidden rounded-lg border bg-card" aria-busy="true" aria-hidden="true">
      <div className="flex gap-4 border-b bg-muted/50 px-3 py-3">
        {Array.from({ length: columns }, (_, index) => (
          <Skeleton key={index} className="h-3 flex-1" />
        ))}
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="flex items-center gap-4 border-b px-3 py-3.5 last:border-0">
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
    <div className="space-y-6" aria-busy="true" aria-hidden="true">
      {Array.from({ length: 3 }, (_, section) => (
        <div key={section} className="space-y-4 rounded-lg border bg-card p-5">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-9 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ))}
    </div>
  );
}

/** Static shell of the dashboard, shown while the client application starts. */
export function AdminShellSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1 bg-background" aria-busy="true">
      <div className="hidden w-60 shrink-0 border-r bg-card p-4 lg:block" aria-hidden="true">
        <Skeleton className="mb-8 h-7 w-32" />
        <div className="space-y-3">
          {Array.from({ length: 7 }, (_, index) => (
            <Skeleton key={index} className="h-7 w-full" />
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col">
        <div className="flex h-14 items-center justify-between border-b bg-card px-4" aria-hidden="true">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="size-8 rounded-full" />
        </div>
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
          <PageHeaderSkeleton />
          <ToolbarSkeleton />
          <CardGridSkeleton count={4} />
        </div>
      </div>
    </div>
  );
}

export function LoginSkeleton() {
  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center p-4" aria-busy="true">
      <div className="w-full max-w-sm space-y-4 rounded-lg border bg-card p-6" aria-hidden="true">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-4 w-56" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-9 w-full" />
      </div>
    </div>
  );
}
