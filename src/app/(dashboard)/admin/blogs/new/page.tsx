import type { Metadata } from "next";
import { NewGuideView } from "@/components/blogs/guide-views";

export const metadata: Metadata = { title: "New travel guide" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function NewGuidePage() {
  return <NewGuideView />;
}
