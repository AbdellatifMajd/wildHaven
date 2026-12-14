import type { Metadata } from "next";
import { ContactMessagesView } from "@/components/contact-messages/contact-messages-view";

export const metadata: Metadata = { title: "Contact Messages" };

// Rendered in the browser below the admin layout (see src/app/(dashboard)/admin/layout.tsx).
export const instant = false;

export default function ContactMessagesPage() {
  return <ContactMessagesView />;
}
