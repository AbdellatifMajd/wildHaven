"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Separator } from "@/components/ui/separator";
import { usePermissions } from "@/hooks/use-permissions";
import { cn } from "@/utils/cn";
import { isActivePath, NAV_GROUPS } from "./nav-config";

type SidebarNavProps = {
  collapsed?: boolean;
  /** Called after a link is clicked (closes the mobile panel). */
  onNavigate?: () => void;
};

/** Navigation grouped by domain; modules the role cannot use are not listed. */
export function SidebarNav({ collapsed = false, onNavigate }: SidebarNavProps) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { can } = usePermissions();

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.permission)),
  })).filter((group) => group.items.length > 0);

  return (
    <nav aria-label={t("nav.mainNavigation")} className="flex-1 overflow-y-auto px-3 py-4">
      {groups.map((group, index) => (
        <div key={group.key} className={cn(index > 0 && "mt-5")}>
          {collapsed ? (
            index > 0 && <Separator className="mb-3" />
          ) : (
            <p className="px-2 pb-1.5 text-xs font-medium text-muted-foreground">
              {t(`nav.groups.${group.key}`)}
            </p>
          )}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActivePath(pathname, item.href);
              const label = t(`nav.items.${item.key}`);
              const Icon = item.icon;
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    title={collapsed ? label : undefined}
                    className={cn(
                      "flex h-8 items-center gap-2.5 rounded-md px-2 text-sm text-zinc-600 transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                      active && "bg-accent font-medium text-foreground",
                      collapsed && "justify-center px-0",
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0", active && "text-foreground")} aria-hidden="true" />
                    <span className={cn("truncate", collapsed && "sr-only")}>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
