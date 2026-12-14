import type { Metadata } from "next";
import { TestimonialsView } from "@/components/testimonials/testimonials-view";

export const metadata: Metadata = { title: "Testimonials" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function TestimonialsPage() {
  return <TestimonialsView />;
}
