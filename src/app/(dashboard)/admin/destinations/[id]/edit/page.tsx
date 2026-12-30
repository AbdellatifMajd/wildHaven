import type { Metadata } from "next";
import { EditDestinationView } from "@/components/destinations/destination-views";

export const metadata: Metadata = { title: "Edit destination" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

/** The id is read in the browser (`useParams`): the page itself is the same for every destination. */
export default function EditDestinationPage() {
  return <EditDestinationView />;
}
