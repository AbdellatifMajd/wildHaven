import {
  CalendarCheck,
  Compass,
  LayoutDashboard,
  Mail,
  MessageSquareQuote,
  Newspaper,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/utils/permissions";

export type NavKey =
  | "overview"
  | "experiences"
  | "blogs"
  | "bookings"
  | "testimonials"
  | "contactMessages"
  | "users"
  | "settings";

export type NavItem = { key: NavKey; href: string; icon: LucideIcon; permission: Permission };
/** "main" has no visible title: it holds the overview, above the titled groups. */
export type NavGroup = { key: "main" | "content" | "business" | "administration"; items: NavItem[] };

export const HOME_PATH = "/admin";

export const NAV_GROUPS: readonly NavGroup[] = [
  {
    key: "main",
    items: [{ key: "overview", href: HOME_PATH, icon: LayoutDashboard, permission: "dashboard.access" }],
  },
  {
    key: "content",
    items: [
      { key: "experiences", href: "/admin/experiences", icon: Compass, permission: "experiences.view" },
      { key: "blogs", href: "/admin/blogs", icon: Newspaper, permission: "blogs.manage" },
    ],
  },
  {
    key: "business",
    items: [
      { key: "bookings", href: "/admin/bookings", icon: CalendarCheck, permission: "bookings.manage" },
      {
        key: "testimonials",
        href: "/admin/testimonials",
        icon: MessageSquareQuote,
        permission: "testimonials.manage",
      },
      {
        key: "contactMessages",
        href: "/admin/contact-messages",
        icon: Mail,
        permission: "contactMessages.manage",
      },
    ],
  },
  {
    key: "administration",
    items: [
      { key: "users", href: "/admin/users", icon: Users, permission: "users.manage" },
      { key: "settings", href: "/admin/settings", icon: Settings, permission: "settings.manage" },
    ],
  },
];

// The overview (/admin) is the parent of every page: it is active on its own URL only.
export const isActivePath = (pathname: string, href: string) =>
  pathname === href || (href !== HOME_PATH && pathname.startsWith(`${href}/`));

export const findNavItem = (pathname: string) =>
  NAV_GROUPS.flatMap((group) => group.items).find((item) => isActivePath(pathname, item.href));
