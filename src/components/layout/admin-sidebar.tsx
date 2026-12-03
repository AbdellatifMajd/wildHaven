"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { setMobileNavOpen } from "@/store/slices/ui-slice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { cn } from "@/utils/cn";
import { Brand } from "./brand";
import { HOME_PATH } from "./nav-config";
import { SidebarNav } from "./sidebar-nav";

export const SIDEBAR_ID = "admin-sidebar";
export const MOBILE_NAV_ID = "admin-mobile-nav";

/** Desktop sidebar (collapsible) and mobile navigation panel. */
export function AdminSidebar() {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  const collapsed = useAppSelector((state) => state.ui.sidebarCollapsed);
  const mobileOpen = useAppSelector((state) => state.ui.mobileNavOpen);
  const closeMobile = () => dispatch(setMobileNavOpen(false));

  return (
    <>
      <aside
        id={SIDEBAR_ID}
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r bg-card transition-[width] duration-200 lg:flex",
          collapsed ? "w-16" : "w-60",
        )}
      >
        <div className={cn("flex h-14 items-center border-b", collapsed ? "justify-center" : "px-4")}>
          <Link
            href={HOME_PATH}
            className="rounded-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <Brand compact={collapsed} subtitle={t("app.adminLabel")} />
          </Link>
        </div>
        <SidebarNav collapsed={collapsed} />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={(open) => dispatch(setMobileNavOpen(open))}>
        <SheetContent id={MOBILE_NAV_ID} side="left" closeLabel={t("actions.close")} className="lg:hidden">
          <SheetTitle className="sr-only">{t("nav.mainNavigation")}</SheetTitle>
          <SheetDescription className="sr-only">{t("app.name")}</SheetDescription>
          <div className="flex h-14 items-center border-b px-4">
            <Link href={HOME_PATH} onClick={closeMobile}>
              <Brand subtitle={t("app.adminLabel")} />
            </Link>
          </div>
          <SidebarNav onNavigate={closeMobile} />
        </SheetContent>
      </Sheet>
    </>
  );
}
