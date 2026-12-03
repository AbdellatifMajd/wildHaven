"use client";

import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { setMobileNavOpen, toggleSidebar } from "@/store/slices/ui-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { MOBILE_NAV_ID, SIDEBAR_ID } from "./admin-sidebar";
import { Breadcrumbs } from "./breadcrumbs";
import { LanguageSwitcher } from "./language-switcher";
import { UserMenu } from "./user-menu";

export function AdminHeader() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const mobileOpen = useAppSelector((state) => state.ui.mobileNavOpen);

  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-card/80 sm:px-5">
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        onClick={() => dispatch(setMobileNavOpen(true))}
        aria-label={t("nav.openMenu")}
        aria-expanded={mobileOpen}
        aria-controls={MOBILE_NAV_ID}
      >
        <Menu aria-hidden="true" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="hidden lg:inline-flex"
        onClick={() => dispatch(toggleSidebar())}
        aria-label={t(collapsed ? "nav.expandSidebar" : "nav.collapseSidebar")}
        aria-expanded={!collapsed}
        aria-controls={SIDEBAR_ID}
      >
        {collapsed ? <PanelLeftOpen aria-hidden="true" /> : <PanelLeftClose aria-hidden="true" />}
      </Button>
      <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-5" />
      <Breadcrumbs />
      <div className="ml-auto flex items-center gap-1">
        <LanguageSwitcher />
        <UserMenu />
      </div>
    </header>
  );
}
