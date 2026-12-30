import { cn } from "@/utils/cn";

/** Small number of what waits for an answer. Its words are written next to it, for screen readers. */
export function WaitingCount({ count, className }: { count: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "min-w-4.5 rounded-full bg-primary px-1 text-center text-[0.6875rem] leading-4.5 font-medium text-primary-foreground tabular-nums",
        className,
      )}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
