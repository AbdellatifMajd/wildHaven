import type { Metadata } from "next";
import { GuidesView } from "@/components/blogs/guides-view";

export const metadata: Metadata = { title: "Travel guides" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function GuidesPage() {
  return <GuidesView />;
}
