"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AdminHeader } from "./admin-header";
import { AdminSidebar } from "./admin-sidebar";
import { useTabTitle, useWaiting } from "./use-waiting";

/** After a move to another page, the keyboard goes on from the new one when what had the focus went away with the former. */
function useFocusOnNewPage() {
  const pathname = usePathname();
  const shown = useRef(pathname);

  useEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    const focused = document.activeElement;
    const isLost = !focused || focused === document.body || focused.getClientRects().length === 0;
    if (isLost) document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [pathname]);
}

/**
 * Floating inset layout: the sidebar sits on the application background and the
 * workspace is a white panel detached from it. The panel owns the scroll, so the
 * header stays in place and sticky elements (tabs, form footer) stick to its edges.
 * Page paddings are exposed as CSS variables for full-bleed sticky elements.
 */
export function AdminShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const waiting = useWaiting();
  useTabTitle(waiting.total);
  useFocusOnNewPage();

  return (
    <TooltipProvider>
      <div className="flex h-dvh overflow-hidden bg-app">
        <a
          href="#main-content"
          className="sr-only rounded-md bg-primary px-3 py-2 text-13 font-medium text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-60"
        >
          {t("app.skipToContent")}
        </a>
        <p role="status" className="sr-only">
          {waiting.text}
        </p>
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
