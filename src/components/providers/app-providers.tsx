"use client";

import { use, type ReactNode } from "react";
import { browser } from "react-dom";
import { useTranslation } from "react-i18next";
import { Toaster } from "@/components/ui/sonner";
import { I18nProvider } from "@/i18n/provider";
import { StoreProvider } from "@/store/provider";

/**
 * Client providers for the dashboard and the login page.
 *
 * The admin UI depends on the browser session (HttpOnly cookie checked through
 * /api/admin/me) and on preferences stored in localStorage (language, sidebar),
 * so it renders in the browser only: during prerendering `use(browser())`
 * suspends to the parent <Suspense> and its skeleton becomes the static shell.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  use(browser("The dashboard needs the browser session and stored preferences."));

  return (
    <StoreProvider>
      <I18nProvider>
        {children}
        <LocalizedToaster />
      </I18nProvider>
    </StoreProvider>
  );
}

/** Toasts with translated accessible labels (rendered inside I18nProvider). */
function LocalizedToaster() {
  const { t } = useTranslation();
  return <Toaster containerAriaLabel={t("toasts.region")} closeLabel={t("actions.close")} />;
}
