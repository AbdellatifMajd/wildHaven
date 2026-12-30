import type { Metadata } from "next";
import { NewMemberView } from "@/components/team/member-views";

export const metadata: Metadata = { title: "New team member" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function NewMemberPage() {
  return <NewMemberView />;
}
