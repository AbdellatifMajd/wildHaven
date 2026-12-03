"use client";

import { useGetMeQuery } from "@/store/api/auth-api";
import { can, type Permission } from "@/utils/permissions";

/**
 * Permissions of the signed-in user, based on /api/admin/me (never on Redux
 * state the client could alter). Purely a UI concern: the API decides.
 */
export function usePermissions() {
  const { data: user } = useGetMeQuery();
  return {
    user,
    can: (permission: Permission) => can(user?.role, permission),
  };
}
