import type { Metadata } from "next";
import { NewBlogView } from "@/components/blogs/blog-form-views";

export const metadata: Metadata = { title: "New article" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function NewBlogPage() {
  return <NewBlogView />;
}
