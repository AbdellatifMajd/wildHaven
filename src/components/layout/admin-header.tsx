"use client";

import { ExternalLink, PanelLeft } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { setMobileNavOpen, toggleSidebar } from "@/store/slices/ui-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { siteHref } from "@/utils/site-url";
import { DESKTOP_QUERY, MOBILE_NAV_ID, SIDEBAR_ID } from "./admin-sidebar";
import { Breadcrumbs } from "./breadcrumbs";
import { LanguageSwitcher } from "./language-switcher";
import { useWaiting } from "./use-waiting";
import { UserMenu } from "./user-menu";
import { WaitingCount } from "./waiting-count";

/** Top bar of the workspace panel: navigation control and breadcrumbs, language and profile. */
export function AdminHeader() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const mobileOpen = useAppSelector((state) => state.ui.mobileNavOpen);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const waiting = useWaiting();

  // Desktop: expand / collapse the sidebar. Tablet and phone: open the navigation panel.
  const navButton = isDesktop
    ? {
        label: t(collapsed ? "nav.expandSidebar" : "nav.collapseSidebar"),
        expanded: !collapsed,
        controls: SIDEBAR_ID,
        onClick: () => dispatch(toggleSidebar()),
      }
    : {
        label: waiting.text ? `${t("nav.openMenu")} (${waiting.text})` : t("nav.openMenu"),
        expanded: mobileOpen,
        controls: MOBILE_NAV_ID,
        onClick: () => dispatch(setMobileNavOpen(true)),
      };

  return (
    <header className="flex h-13 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
      <Button
        variant="ghost"
        size="icon-sm"
        className="relative -ml-1"
        onClick={navButton.onClick}
        aria-expanded={navButton.expanded}
        aria-controls={navButton.controls}
      >
        <PanelLeft aria-hidden="true" />
        <span className="sr-only">{navButton.label}</span>
        {/* On a phone the menu, and its numbers, are closed. */}
        {waiting.total > 0 && (
          <WaitingCount
            count={waiting.total}
            className="absolute -top-1 -right-1 min-w-4 leading-4 touch:top-0.5 touch:right-0.5 md:hidden"
          />
        )}
      </Button>
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-1">
        <Button asChild variant="ghost" size="sm" className="text-foreground-secondary">
          <a href={siteHref()} target="_blank" rel="noopener" aria-label={t("nav.viewSite")}>
            <ExternalLink aria-hidden="true" />
            <span className="hidden sm:inline">{t("nav.viewSite")}</span>
          </a>
        </Button>
        <LanguageSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
