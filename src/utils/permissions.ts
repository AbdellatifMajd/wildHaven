import type { Role } from "@/types/entities";

/** What the dashboard shows to each role. The routes check the same roles by themselves (src/lib/auth/admin-routes.test.ts). */
export type Permission =
  | "dashboard.access"
  | "experiences.view"
  | "experiences.manage"
  | "blogs.manage"
  | "destinations.manage"
  | "team.manage"
  | "bookings.manage"
  | "testimonials.manage"
  | "contactMessages.manage"
  | "analytics.view"
  | "users.manage"
  | "settings.manage";

const MATRIX: Record<Permission, readonly Role[]> = {
  "dashboard.access": ["ADMIN", "EDITOR"],
  "experiences.view": ["ADMIN", "EDITOR"],
  "experiences.manage": ["ADMIN"],
  "blogs.manage": ["ADMIN", "EDITOR"],
  "destinations.manage": ["ADMIN", "EDITOR"],
  "team.manage": ["ADMIN"],
  "bookings.manage": ["ADMIN", "EDITOR"],
  "testimonials.manage": ["ADMIN", "EDITOR"],
  "contactMessages.manage": ["ADMIN", "EDITOR"],
  "analytics.view": ["ADMIN", "EDITOR"],
  "users.manage": ["ADMIN"],
  "settings.manage": ["ADMIN"],
};

export function can(role: Role | undefined, permission: Permission) {
  return role !== undefined && MATRIX[permission].includes(role);
}
