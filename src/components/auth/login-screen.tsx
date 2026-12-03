"use client";

import { useTranslation } from "react-i18next";
import { Brand } from "@/components/layout/brand";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { LoginForm } from "./login-form";

export function LoginScreen() {
  const { t } = useTranslation("auth");

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col items-center justify-center bg-background px-4 py-10">
      <div className="absolute top-3 right-3">
        <LanguageSwitcher />
      </div>
      <main className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Brand />
        </div>
        <div className="rounded-lg border bg-card p-6 shadow-xs">
          <div className="mb-6 space-y-1">
            <h1 className="text-lg font-semibold tracking-tight">{t("login.title")}</h1>
            <p className="text-sm text-muted-foreground">{t("login.subtitle")}</p>
          </div>
          <LoginForm />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">{t("login.footer")}</p>
      </main>
    </div>
  );
}
