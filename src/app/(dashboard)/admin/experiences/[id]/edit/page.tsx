import type { Metadata } from "next";
import { EditExperienceView } from "@/components/experiences/form/experience-views";

export const metadata: Metadata = { title: "Edit experience" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

/** The id is read in the browser (`useParams`): the page itself is the same for every experience. */
export default function EditExperiencePage() {
  return <EditExperienceView />;
}
