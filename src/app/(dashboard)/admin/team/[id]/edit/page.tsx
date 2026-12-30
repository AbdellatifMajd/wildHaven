import type { Metadata } from "next";
import { EditMemberView } from "@/components/team/member-views";

export const metadata: Metadata = { title: "Edit team member" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

/** The id is read in the browser (`useParams`): the page itself is the same for every member. */
export default function EditMemberPage() {
  return <EditMemberView />;
}
