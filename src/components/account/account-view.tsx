"use client";

import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/shared/page-header";
import { usePermissions } from "@/hooks/use-permissions";
import { NameForm } from "./name-form";
import { PasswordForm } from "./password-form";

/** What everyone can change in their own account. The rest belongs to the page of the users. */
export function AccountView() {
  const { t } = useTranslation("users");
  const { user } = usePermissions();
  // The dashboard only opens once it is known (SessionGate).
  if (!user) return null;

  return (
    <>
      <PageHeader title={t("account.title")} description={t("account.description")} />
      <div className="grid max-w-3xl grid-cols-1 gap-4">
        <NameForm user={user} />
        <PasswordForm email={user.email} />
      </div>
    </>
  );
}
