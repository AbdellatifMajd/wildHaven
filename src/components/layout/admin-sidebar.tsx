"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/hooks/use-media-query";
import { setMobileNavOpen } from "@/store/slices/ui-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { cn } from "@/utils/cn";
import { Brand } from "./brand";
import { HOME_PATH } from "./nav-config";
import { SidebarNav } from "./sidebar-nav";

export const SIDEBAR_ID = "admin-sidebar";
export const MOBILE_NAV_ID = "admin-mobile-nav";
/** From this width the sidebar can be expanded; tablets below it keep the icon rail. */
export const DESKTOP_QUERY = "(min-width: 1024px)";

/**
 * Navigation sitting on the application background, outside the workspace panel.
 * Desktop: expanded or icon rail (user preference). Tablet: icon rail. Phone: Sheet.
 */
export function AdminSidebar() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const prefersCollapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const mobileOpen = useAppSelector((state) => state.ui.mobileNavOpen);
  const isDesktop = useMediaQuery(DESKTOP_QUERY);
  const collapsed = prefersCollapsed || !isDesktop;
  const closeMobile = () => dispatch(setMobileNavOpen(false));

  return (
    <>
      <aside
        id={SIDEBAR_ID}
        className={cn(
          "hidden shrink-0 flex-col overflow-hidden py-2 transition-[width] duration-200 ease-out md:flex",
          collapsed ? "w-14" : "w-58",
        )}
      >
        <SidebarBrand compact={collapsed} />
        <SidebarNav collapsed={collapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={(open) => dispatch(setMobileNavOpen(open))}>
        <SheetContent
          id={MOBILE_NAV_ID}
          side="left"
          closeLabel={t("actions.close")}
          className="w-64 bg-app py-2"
        >
          <SheetTitle className="sr-only">{t("nav.mainNavigation")}</SheetTitle>
          <SheetDescription className="sr-only">{t("app.name")}</SheetDescription>
          <SidebarBrand onNavigate={closeMobile} />
          <SidebarNav onNavigate={closeMobile} />
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Same height as the workspace header, so the mark lines up with it. */
function SidebarBrand({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  return (
    <div className="flex h-13 shrink-0 items-center px-3">
      <Link
        href={HOME_PATH}
        onClick={onNavigate}
        className="flex min-w-0 rounded-md px-0.5 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        <Brand compact={compact} />
      </Link>
    </div>
  );
}
