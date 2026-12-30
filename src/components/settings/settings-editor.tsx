"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { DraftCopyNotice } from "@/components/content/draft-copy-notice";
import { FormBar } from "@/components/content/form-bar";
import { LeaveGuard } from "@/components/content/leave-guard";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { useDraftCopy } from "@/hooks/use-draft-copy";
import type { SiteSettingsDTO } from "@/store/api/settings-api";
import { focusField } from "@/utils/focus-field";
import { AboutSection } from "./about-section";
import { ContactSection } from "./contact-section";
import { LegalSection } from "./legal-section";
import { MealsSection } from "./meals-section";
import { ProfilesSection } from "./profiles-section";
import { fieldId, useSettingsForm } from "./use-settings-form";
import { WhatsappSection } from "./whatsapp-section";

/** The settings of the site, on one page: what is often changed first, the rest folded. */
export function SettingsEditor({ settings }: { settings: SiteSettingsDTO }) {
  const { t } = useTranslation("settings");
  const { t: tContent } = useTranslation("content");
  const api = useSettingsForm(settings);
  const { isDirty, isSaving, save, reset } = api;
  const copy = useDraftCopy("settings", api);
  const [isCancelling, setIsCancelling] = useState(false);

  // Pages stay mounted: a question left open would still cover the screen when the page comes back.
  useLayoutEffect(() => () => setIsCancelling(false), []);

  // The link of the page of the team: "Écrire la présentation".
  useEffect(() => {
    if (window.location.hash === "#about") focusField(fieldId("about"));
  }, []);

  const cancel = () => {
    reset();
    setIsCancelling(false);
  };

  return (
    <>
      <LeaveGuard isDirty={isDirty} onSave={save} onDiscard={() => reset()} />
      <PageHeader title={t("title")} description={t("description")} />
      <DraftCopyNotice copy={copy} />

      {/* While it is saved nothing can be typed: the form starts again from what was stored. */}
      <div inert={isSaving} className="grid max-w-3xl grid-cols-1 gap-4">
        <ContactSection api={api} />
        <WhatsappSection api={api} />
        <ProfilesSection api={api} />
        <AboutSection api={api} />
        <MealsSection api={api} />
        <LegalSection api={api} />
      </div>

      <FormBar status={tContent(isSaving ? "publishing.saving" : isDirty ? "publishing.unsaved" : "publishing.saved")}>
        {isDirty && (
          <Button type="button" variant="outline" disabled={isSaving} onClick={() => setIsCancelling(true)}>
            {t("cancel.action")}
          </Button>
        )}
        <Button type="button" isLoading={isSaving} onClick={() => void save()}>
          {t("save")}
        </Button>
      </FormBar>
      <ConfirmDialog
        open={isCancelling}
        onOpenChange={setIsCancelling}
        title={t("cancel.title")}
        description={t("cancel.description")}
        cancelLabel={t("cancel.keep")}
        confirmLabel={t("cancel.confirm")}
        onConfirm={cancel}
      />
    </>
  );
}
