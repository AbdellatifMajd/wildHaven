import type { Metadata } from "next";
import { EditBlogView } from "@/components/blogs/blog-form-views";

export const metadata: Metadata = { title: "Edit article" };

// Rendered in the browser below the admin layout; the id is read with useParams.
export const instant = false;

export default function EditBlogPage() {
  return <EditBlogView />;
}
