import {
  CalendarCheck,
  Compass,
  Mail,
  MessageSquareQuote,
  Newspaper,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "@/utils/permissions";

export type NavKey =
  | "experiences"
  | "blogs"
  | "bookings"
  | "testimonials"
  | "contactMessages"
  | "users"
  | "settings";

export type NavItem = { key: NavKey; href: string; icon: LucideIcon; permission: Permission };
export type NavGroup = { key: "content" | "business" | "administration"; items: NavItem[] };

export const HOME_PATH = "/admin/experiences";

export const NAV_GROUPS: readonly NavGroup[] = [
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

export const isActivePath = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

export const findNavItem = (pathname: string) =>
  NAV_GROUPS.flatMap((group) => group.items).find((item) => isActivePath(pathname, item.href));
