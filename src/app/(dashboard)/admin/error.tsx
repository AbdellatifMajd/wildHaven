"use client";

import { ErrorState } from "@/components/shared/states";

/** An unexpected error on one screen: the menu stays, and the other screens still work. */
export default function AdminError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorState onRetry={retry} />;
}
