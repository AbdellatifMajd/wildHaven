import type { Metadata } from "next";
import { EditGuideView } from "@/components/blogs/guide-views";

export const metadata: Metadata = { title: "Edit travel guide" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

/** The id is read in the browser (`useParams`): the page itself is the same for every guide. */
export default function EditGuidePage() {
  return <EditGuideView />;
}
