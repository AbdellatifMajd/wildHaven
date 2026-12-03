"use client";

import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useLogoutMutation } from "@/store/api/auth-api";

/**
 * Clears the HttpOnly cookie through /api/auth/logout, then reloads on the
 * login page so that no client state (RTK Query cache, pages kept alive by
 * Activity) survives the session.
 */
export function useLogout() {
  const { t } = useTranslation("auth");
  const [logoutRequest, { isLoading }] = useLogoutMutation();

  const logout = async () => {
    try {
      await logoutRequest().unwrap();
      // Deliberate full reload (not router.push): it discards every client-side
      // state of the closed session, and `replace` keeps the dashboard out of history.
      window.location.replace("/login");
    } catch {
      toast.error(t("logout.error"));
    }
  };

  return { logout, isLoggingOut: isLoading };
}
