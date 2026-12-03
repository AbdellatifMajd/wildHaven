"use client";

import type { ReactNode } from "react";
import { ForbiddenState } from "@/components/shared/states";
import { usePermissions } from "@/hooks/use-permissions";
import type { Permission } from "@/utils/permissions";

/**
 * Protects direct navigation to a page the role may not use (403 screen).
 * The API still enforces its own rules.
 */
export function RoleGuard({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { can } = usePermissions();
  if (!can(permission)) return <ForbiddenState />;
  return children;
}
