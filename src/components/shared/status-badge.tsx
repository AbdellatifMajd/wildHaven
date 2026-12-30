import type { ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import type { BookingStatus } from "@/types/entities";
import { cn } from "@/utils/cn";

export type StatusTone = "success" | "warning" | "danger" | "neutral";

const DOT_COLORS: Record<StatusTone, string> = {
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-destructive",
  neutral: "bg-muted-foreground",
};

/** Neutral badge: a small dot carries the colour, the label carries the meaning. */
export function StatusBadge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <Badge>
      <span className={cn("size-1.5 shrink-0 rounded-full", DOT_COLORS[tone])} aria-hidden="true" />
      {children}
    </Badge>
  );
}

/** Roles are not statuses: plain neutral badge, no dot. */
export function RoleBadge({ children }: { children: ReactNode }) {
  return <Badge variant="muted">{children}</Badge>;
}

export const BOOKING_TONES: Record<BookingStatus, StatusTone> = {
  PENDING: "warning",
  CONFIRMED: "success",
  CANCELLED: "danger",
};

export const publicationTone = (published: boolean): StatusTone =>
  published ? "success" : "neutral";
