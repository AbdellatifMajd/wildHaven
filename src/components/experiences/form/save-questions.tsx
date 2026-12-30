"use client";

import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

/** What is asked before a save that visitors will notice. */
export type SaveQuestion = "publish" | "unpublish" | "address";

type SaveQuestionsProps = {
  question: SaveQuestion | null;
  /** What is about to be published, in one line. */
  recap: string;
  /** The address that visitors know and the one that would replace it. */
  address: { from: string; to: string } | null;
  onClose: () => void;
  onPublish: () => void;
  onUnpublish: () => void;
  onChangeAddress: () => void;
  /** Absent when the address changes with the type: it cannot be kept. */
  onKeepAddress?: () => void;
};

export function SaveQuestions({ question, recap, address, onClose, onPublish, onUnpublish, ...answers }: SaveQuestionsProps) {
  const { t } = useTranslation("experiences");
  const dialog = (name: SaveQuestion) => ({ open: question === name, onOpenChange: (isOpen: boolean) => !isOpen && onClose() });

  return (
    <>
      <ConfirmDialog
        {...dialog("publish")}
        title={t("questions.publish.title")}
        description={
          <>
            <span className="block font-medium text-foreground">{recap}</span>
            <span className="mt-2 block">{t("questions.publish.description")}</span>
            {address && <span className="mt-2 block break-words">{t("form.address.willChange", address)}</span>}
          </>
        }
        confirmLabel={t("form.actions.publish")}
        onConfirm={onPublish}
      />
      <ConfirmDialog
        {...dialog("unpublish")}
        title={t("questions.unpublish.title")}
        description={t("questions.unpublish.description")}
        confirmLabel={t("form.actions.unpublish")}
        onConfirm={onUnpublish}
      />
      <AddressQuestion {...dialog("address")} {...answers} address={address} />
    </>
  );
}

type AddressQuestionProps = Pick<SaveQuestionsProps, "address" | "onChangeAddress" | "onKeepAddress"> & {
  open: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

/** Escape goes back to the form without saving anything. */
function AddressQuestion({ open, onOpenChange, address, onChangeAddress, onKeepAddress }: AddressQuestionProps) {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("questions.address.title")}</AlertDialogTitle>
          <AlertDialogDescription className="break-words">{address && t("form.address.willChange", address)}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {onKeepAddress ? (
            <Button variant="outline" onClick={onKeepAddress}>
              {t("questions.address.keep")}
            </Button>
          ) : (
            <AlertDialogCancel asChild>
              <Button variant="outline">{tc("actions.cancel")}</Button>
            </AlertDialogCancel>
          )}
          <Button onClick={onChangeAddress}>{t("questions.address.change")}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
