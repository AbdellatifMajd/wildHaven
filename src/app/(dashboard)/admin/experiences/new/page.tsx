import type { Metadata } from "next";
import { NewExperienceView } from "@/components/experiences/form/experience-views";

export const metadata: Metadata = { title: "New experience" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function NewExperiencePage() {
  return <NewExperienceView />;
}
