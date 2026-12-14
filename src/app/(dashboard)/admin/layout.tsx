import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import { SessionGate } from "@/components/auth/session-gate";
import { AdminShell } from "@/components/layout/admin-shell";
import { AppProviders } from "@/components/providers/app-providers";
import { AdminShellSkeleton } from "@/components/shared/skeletons";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Wild Heaven Admin" },
  robots: { index: false, follow: false },
};

/**
 * The authenticated dashboard renders in the browser (`use(browser())` in
 * AppProviders) and loads its data with RTK Query, so the server cannot
 * prerender the pages below this layout: opt out of instant-navigation
 * validation instead of reporting a false positive in development.
 */
export const instant = false;

/**
 * The static shell is the skeleton; the dashboard itself renders in the
 * browser once the session (HttpOnly cookie → /api/admin/me) is restored.
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AppProviders>
        <SessionGate>
          <AdminShell>{children}</AdminShell>
        </SessionGate>
      </AppProviders>
    </Suspense>
  );
}
