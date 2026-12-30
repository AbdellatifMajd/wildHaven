import type { Metadata } from "next";
import { AccountView } from "@/components/account/account-view";

export const metadata: Metadata = { title: "My account" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function AccountPage() {
  return <AccountView />;
}
