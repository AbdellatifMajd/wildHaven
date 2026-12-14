import type { Role } from "@/types/entities";

/**
 * UI permission matrix. The backend remains the security authority: this only
 * hides what a role is not supposed to use (see README-DASHBOARD.md for the
 * places where the backend enforces less than this matrix).
 */
export type Permission =
  | "dashboard.access"
  | "experiences.view"
  | "experiences.manage"
  | "blogs.manage"
  | "bookings.manage"
  | "testimonials.manage"
  | "contactMessages.manage"
  | "users.manage"
  | "settings.manage";

const MATRIX: Record<Permission, readonly Role[]> = {
  "dashboard.access": ["ADMIN", "EDITOR"],
  "experiences.view": ["ADMIN", "EDITOR"],
  "experiences.manage": ["ADMIN"],
  "blogs.manage": ["ADMIN", "EDITOR"],
  "bookings.manage": ["ADMIN", "EDITOR"],
  "testimonials.manage": ["ADMIN", "EDITOR"],
  "contactMessages.manage": ["ADMIN", "EDITOR"],
  "users.manage": ["ADMIN"],
  "settings.manage": ["ADMIN"],
};

export function can(role: Role | undefined, permission: Permission) {
  return role !== undefined && MATRIX[permission].includes(role);
}
