import type { Metadata } from "next";
import { NewDestinationView } from "@/components/destinations/destination-views";

export const metadata: Metadata = { title: "New destination" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function NewDestinationPage() {
  return <NewDestinationView />;
}
