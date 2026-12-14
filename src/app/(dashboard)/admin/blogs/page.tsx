import type { Metadata } from "next";
import { BlogsView } from "@/components/blogs/blogs-view";

export const metadata: Metadata = { title: "Blogs" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function BlogsPage() {
  return <BlogsView />;
}
