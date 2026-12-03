import type { ReactNode } from "react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { BlogStatus, BookingStatus, Role, TestimonialStatus } from "@/types/entities";

/** Status pill: a text label plus a coloured dot (never colour alone). */
export function StatusBadge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return (
    <Badge tone={tone}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />
      {children}
    </Badge>
  );
}

export const BOOKING_TONES: Record<BookingStatus, BadgeTone> = {
  PENDING: "warning",
  CONFIRMED: "success",
  CANCELLED: "danger",
};

export const BLOG_TONES: Record<BlogStatus, BadgeTone> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
};

export const TESTIMONIAL_TONES: Record<TestimonialStatus, BadgeTone> = {
  PENDING: "warning",
  APPROVED: "success",
};

export const ROLE_TONES: Record<Role, BadgeTone> = {
  ADMIN: "info",
  EDITOR: "neutral",
  USER: "outline",
};

export const publicationTone = (published: boolean): BadgeTone => (published ? "success" : "neutral");
