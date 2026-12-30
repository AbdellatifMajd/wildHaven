"use client";

import { useId } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { usePermissions } from "@/hooks/use-permissions";
import { cn } from "@/utils/cn";
import { isActivePath, NAV_GROUPS, type NavItem } from "./nav-config";
import { useWaiting } from "./use-waiting";
import { WaitingCount } from "./waiting-count";

type SidebarNavProps = {
  /** Icon-only rail: labels become tooltips (and stay available to screen readers). */
  collapsed?: boolean;
  /** Called after a link is clicked (closes the mobile panel). */
  onNavigate?: () => void;
};

/** Navigation grouped by domain; modules the role cannot use are not listed. */
export function SidebarNav({ collapsed = false, onNavigate }: SidebarNavProps) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { can } = usePermissions();
  const idPrefix = useId();

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => can(item.permission)),
  })).filter((group) => group.items.length > 0);

  return (
    <nav
      aria-label={t("nav.mainNavigation")}
      className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-3 pb-3"
    >
      {groups.map((group) => {
        const labelId = `${idPrefix}-${group.key}`;
        return (
          <div key={group.key} className="mt-4 first:mt-1">
            {/* Kept (transparent) when collapsed so icons never shift vertically. */}
            {group.key !== "main" && (
              <p
                id={labelId}
                className={cn(
                  "flex h-7 items-center px-2 text-xs font-medium whitespace-nowrap text-foreground-secondary transition-opacity duration-150",
                  collapsed && "opacity-0",
                )}
              >
                {t(`nav.groups.${group.key}`)}
              </p>
            )}
            <ul aria-labelledby={group.key !== "main" ? labelId : undefined} className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.key}>
                  <NavLink
                    item={item}
                    active={isActivePath(pathname, item.href)}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

type NavLinkProps = {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
};

function NavLink({ item, active, collapsed, onNavigate }: NavLinkProps) {
  const { t } = useTranslation();
  const { counts, textOf } = useWaiting();
  const name = t(`nav.items.${item.key}`);
  const waiting = item.waiting && textOf(item.waiting);
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-8 items-center gap-2.5 rounded-md px-2 text-13 font-medium whitespace-nowrap transition-colors duration-150 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 touch:min-h-11",
        active
          ? "bg-selected text-foreground"
          : "text-foreground-secondary hover:bg-accent hover:text-foreground",
      )}
    >
      <Icon
        className={cn(
          "size-4 shrink-0 transition-colors duration-150",
          active ? "text-foreground" : "text-muted-foreground group-hover:text-foreground",
        )}
        aria-hidden="true"
      />
      <span className={cn("truncate", collapsed && "sr-only")}>{name}</span>
      {item.waiting && waiting && (
        <>
          <WaitingCount
            count={counts[item.waiting]}
            className={collapsed ? "absolute -top-1 -right-1 min-w-4 leading-4" : "ml-auto"}
          />
          <span className="sr-only">{waiting}</span>
        </>
      )}
    </Link>
  );

  if (!collapsed) return link;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">{waiting ? `${name} · ${waiting}` : name}</TooltipContent>
    </Tooltip>
  );
}
