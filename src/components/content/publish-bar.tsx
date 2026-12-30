"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { FormBar } from "./form-bar";

type PublishBarProps = {
  isOnline: boolean;
  /** Something is stored already. */
  isSaved: boolean;
  isDirty: boolean;
  isBusy: boolean;
  /** Saves and leaves the publication as it is: for a page that is online, saving is publishing. */
  onSave: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
};

/** The bar of a content that is a draft or online: its state, then one main button that says what it does. */
export function PublishBar({ isOnline, isSaved, isDirty, isBusy, onSave, onPublish, onUnpublish }: PublishBarProps) {
  const { t } = useTranslation("content");
  const state = isBusy ? t("publishing.saving") : isDirty ? t("publishing.unsaved") : isSaved && t("publishing.saved");

  return (
    <FormBar status={state}>
      <Button type="button" variant="outline" disabled={isBusy} onClick={isOnline ? onUnpublish : onSave}>
        {t(isOnline ? "publishing.unpublish" : "publishing.saveDraft")}
      </Button>
      <Button type="button" isLoading={isBusy} onClick={isOnline ? onSave : onPublish}>
        {t(isOnline ? "publishing.publishChanges" : "publishing.publish")}
      </Button>
    </FormBar>
  );
}
