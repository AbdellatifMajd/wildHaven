"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminHeader } from "./admin-header";
import { AdminSidebar } from "./admin-sidebar";

/**
 * Floating inset layout: the sidebar sits on the application background and the
 * workspace is a white panel detached from it. The panel owns the scroll, so the
 * header stays in place and sticky elements (tabs, form footer) stick to its edges.
 * Page paddings are exposed as CSS variables for full-bleed sticky elements.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <TooltipProvider>
      <div className="flex h-dvh overflow-hidden bg-app">
        <a
          href="#main-content"
          className="sr-only rounded-md bg-primary px-3 py-2 text-13 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60"
        >
          {t("app.skipToContent")}
        </a>
        <AdminSidebar />
        <div className="flex min-w-0 flex-1 flex-col md:py-2 md:pr-2">
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background md:rounded-md md:border">
            <AdminHeader />
            {/* `relative` keeps the hidden inputs of a form in here: outside, they would make the page itself scroll. */}
            <main
              id="main-content"
              tabIndex={-1}
              className="relative min-h-0 flex-1 overflow-y-auto outline-none [--page-pb:1.25rem] [--page-pt:1rem] [--page-px:1rem] sm:[--page-pt:1.25rem] sm:[--page-px:1.5rem]"
            >
              <div className="flex min-h-full flex-col gap-4 px-(--page-px) pt-(--page-pt) pb-(--page-pb)">
                {children}
              </div>
            </main>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
