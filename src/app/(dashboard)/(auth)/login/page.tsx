import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginScreen } from "@/components/auth/login-screen";
import { AppProviders } from "@/components/providers/app-providers";
import { LoginSkeleton } from "@/components/shared/skeletons";

export const metadata: Metadata = {
  title: "Connexion",
  robots: { index: false, follow: false },
};

/** Browser-only page (see AppProviders): nothing to validate on the server. */
export const instant = false;

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginSkeleton />}>
      <AppProviders>
        <LoginScreen />
      </AppProviders>
    </Suspense>
  );
}
