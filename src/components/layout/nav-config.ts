import {
  BookOpen,
  CalendarCheck,
  ChartColumn,
  Compass,
  Contact,
  LayoutDashboard,
  Mail,
  MapPin,
  MessageSquareQuote,
  Settings,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Waiting } from "@/store/api/bookings-api";
import type { Permission } from "@/utils/permissions";

export type NavKey =
  | "overview"
  | "experiences"
  | "destinations"
  | "blogs"
  | "team"
  | "bookings"
  | "testimonials"
  | "contactMessages"
  | "analytics"
  | "users"
  | "settings"
  | "account";

export type NavItem = {
  key: NavKey;
  href: string;
  icon: LucideIcon;
  permission: Permission;
  /** Shows how many of them nobody has answered yet. */
  waiting?: keyof Waiting;
};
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
      { key: "destinations", href: "/admin/destinations", icon: MapPin, permission: "destinations.manage" },
      // Travel guides of the public site (table Blog).
      { key: "blogs", href: "/admin/blogs", icon: BookOpen, permission: "blogs.manage" },
      { key: "team", href: "/admin/team", icon: Contact, permission: "team.manage" },
    ],
  },
  {
    key: "business",
    items: [
      {
        key: "bookings",
        href: "/admin/bookings",
        icon: CalendarCheck,
        permission: "bookings.manage",
        waiting: "bookings",
      },
      {
        key: "testimonials",
        href: "/admin/testimonials",
        icon: MessageSquareQuote,
        permission: "testimonials.manage",
        waiting: "reviews",
      },
      {
        key: "contactMessages",
        href: "/admin/contact-messages",
        icon: Mail,
        permission: "contactMessages.manage",
        waiting: "messages",
      },
      { key: "analytics", href: "/admin/analytics", icon: ChartColumn, permission: "analytics.view" },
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

/** In the menu of the profile, not in the navigation. */
export const ACCOUNT = { key: "account", href: "/admin/account" } as const satisfies Pick<NavItem, "key" | "href">;

// The overview (/admin) is the parent of every page: it is active on its own URL only.
export const isActivePath = (pathname: string, href: string) =>
  pathname === href || (href !== HOME_PATH && pathname.startsWith(`${href}/`));

/** The page of an address, for the breadcrumb and the title of the tab. */
export const findNavItem = (pathname: string): Pick<NavItem, "key" | "href"> | undefined =>
  [...NAV_GROUPS.flatMap((group) => group.items), ACCOUNT].find((item) => isActivePath(pathname, item.href));
