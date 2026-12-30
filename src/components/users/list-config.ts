import { ALL, compareDate, compareText, type ListConfig } from "@/hooks/use-list-controls";
import { ROLES, type Role, type UserDTO } from "@/types/entities";

export type UserFilters = { role: typeof ALL | Role };
export type UserSortKey = "name" | "email" | "role" | "createdAt";

/** The roles that are given. An older account can still have USER, without access to anything. */
export const GIVEN_ROLES = ["ADMIN", "EDITOR"] as const satisfies readonly Role[];

const roleRank = (role: Role) => ROLES.indexOf(role);

export const userListConfig: ListConfig<UserDTO, UserFilters, UserSortKey> = {
  searchText: (user) => [user.name, user.email],
  initialFilters: { role: ALL },
  matchesFilters: (user, filters) => filters.role === ALL || user.role === filters.role,
  sorters: {
    name: (a, b) => compareText(a.name, b.name),
    email: (a, b) => compareText(a.email, b.email),
    role: (a, b) => roleRank(a.role) - roleRank(b.role),
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 10,
};
