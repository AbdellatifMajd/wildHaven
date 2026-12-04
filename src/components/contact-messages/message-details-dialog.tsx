"use client";

import { Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DetailList } from "@/components/shared/detail-list";
import { useFormatters } from "@/hooks/use-formatters";
import type { ContactMessageDTO } from "@/types/entities";

type MessageDetailsDialogProps = {
  message: ContactMessageDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDelete: (message: ContactMessageDTO) => void;
};

export function MessageDetailsDialog({ message, open, onOpenChange, onDelete }: MessageDetailsDialogProps) {
  const { t } = useTranslation("contactMessages");
  const { t: tc } = useTranslation();
  const format = useFormatters();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl" closeLabel={tc("actions.close")}>
        {message && (
          <>
            <DialogHeader>
              <DialogTitle>{t("details.title", { name: message.name })}</DialogTitle>
              <DialogDescription>
                {t("details.description", { date: format.dateTime(message.createdAt) })}
              </DialogDescription>
            </DialogHeader>

            <DialogBody className="grid gap-5">
              <DetailList
                items={[
                  {
                    label: t("details.email"),
                    value: (
                      <a href={`mailto:${message.email}`} className="underline-offset-4 hover:underline">
                        {message.email}
                      </a>
                    ),
                  },
                  {
                    label: t("details.phone"),
                    value: message.phone ? (
                      <a href={`tel:${message.phone}`} className="tabular-nums underline-offset-4 hover:underline">
                        {message.phone}
                      </a>
                    ) : (
                      <span className="text-muted-foreground">{t("details.noPhone")}</span>
                    ),
                  },
                ]}
              />

              <section className="grid gap-2">
                <h3 className="text-xs font-medium text-muted-foreground">{t("details.message")}</h3>
                <p className="rounded-md border bg-muted px-3.5 py-3 text-13 leading-relaxed whitespace-pre-wrap">
                  {message.message}
                </p>
              </section>
            </DialogBody>

            <DialogFooter>
              <Button
                variant="outline"
                className="text-destructive hover:text-destructive sm:mr-auto"
                onClick={() => onDelete(message)}
              >
                <Trash2 aria-hidden="true" />
                {t("actions.delete")}
              </Button>
              <DialogClose asChild>
                <Button variant="outline">{tc("actions.close")}</Button>
              </DialogClose>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
