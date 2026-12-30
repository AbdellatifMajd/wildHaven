"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { AdminShellSkeleton } from "@/components/shared/skeletons";
import { ErrorState } from "@/components/shared/states";
import { hasCopies } from "@/hooks/draft-copy";
import { useLogout } from "@/hooks/use-logout";
import { useGetMeQuery } from "@/store/api/auth-api";
import type { Role } from "@/types/entities";
import { getErrorStatus } from "@/utils/api-error";
import { can } from "@/utils/permissions";

/**
 * Restores the session from the HttpOnly cookie through /api/admin/me.
 * - 401 (no or expired token) or 404 (deleted account): redirect to /login.
 * - Role without dashboard access (USER): dedicated screen.
 * Any later 401 from the API invalidates this query (see base-api.ts).
 */
export function SessionGate({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const pathname = usePathname();
  const { data: user, error, isLoading, refetch } = useGetMeQuery();

  const status = getErrorStatus(error);
  const sessionInvalid = status === 401 || status === 404;
  // After a failed refetch RTK Query keeps the last user: the session existed and expired.
  const expired = sessionInvalid && user !== undefined;

  useEffect(() => {
    if (!expired) return;
    // One sentence instead of those of the requests that have just been refused.
    toast.dismiss();
    toast.info(t(hasCopies() ? "errors.sessionKept" : "errors.UNAUTHORIZED"), { id: "session" });
  }, [expired, t]);

  // Again when the page that was asked meanwhile arrives: the sign-in comes back to that one.
  useEffect(() => {
    if (sessionInvalid) router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [sessionInvalid, pathname, router]);

  if (isLoading || sessionInvalid) return <AdminShellSkeleton />;

  if (error || !user) {
    return (
      <div className="flex min-h-dvh flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md rounded-md bg-background">
          <ErrorState onRetry={() => void refetch()} />
        </div>
      </div>
    );
  }

  if (!can(user.role, "dashboard.access")) return <DashboardForbidden role={user.role} />;

  return children;
}

function DashboardForbidden({ role }: { role: Role }) {
  const { t } = useTranslation();
  const { t: tAuth } = useTranslation("auth");
  const { logout, isLoggingOut } = useLogout();

  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-app p-4">
      <div role="alert" className="w-full max-w-md rounded-md border bg-background p-6 text-center">
        <div className="mx-auto mb-3 flex size-9 items-center justify-center rounded-md border">
          <ShieldAlert className="size-4 text-muted-foreground" aria-hidden="true" />
        </div>
        <h1 className="text-15 font-semibold">{tAuth("forbidden.title")}</h1>
        <p className="mt-1 text-13 text-muted-foreground">
          {tAuth("forbidden.description", { role: t(`roles.${role}`) })}
        </p>
        <Button className="mt-5" variant="outline" isLoading={isLoggingOut} onClick={() => void logout()}>
          <LogOut aria-hidden="true" />
          {t("actions.logout")}
        </Button>
      </div>
    </div>
  );
}
