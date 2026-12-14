import type { Metadata } from "next";
import { OverviewView } from "@/components/overview/overview-view";

export const metadata: Metadata = { title: "Overview" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function AdminOverviewPage() {
  return <OverviewView />;
}
