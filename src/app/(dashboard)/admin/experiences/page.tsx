import type { Metadata } from "next";
import { ExperiencesView } from "@/components/experiences/experiences-view";

export const metadata: Metadata = { title: "Experiences" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function ExperiencesPage() {
  return <ExperiencesView />;
}
