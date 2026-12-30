import type { Metadata } from "next";
import { DestinationsView } from "@/components/destinations/destinations-view";

export const metadata: Metadata = { title: "Destinations" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function DestinationsPage() {
  return <DestinationsView />;
}
