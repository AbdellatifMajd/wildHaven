import type { Metadata } from "next";
import { EditExperienceView } from "@/components/experiences/experience-form-views";

export const metadata: Metadata = { title: "Edit experience" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

/** The id is read on the client (useParams) inside the browser-only dashboard. */
export default function EditExperiencePage() {
  return <EditExperienceView />;
}
