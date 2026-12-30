"use client";

import { CalendarPlus, Check, Trash2, Undo2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { messageAnswer } from "@/components/bookings/answer";
import { AnswerPanel, answerTextId } from "@/components/bookings/answer-panel";
import { DetailList } from "@/components/shared/detail-list";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFormatters } from "@/hooks/use-formatters";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { ContactMessageDTO } from "@/types/entities";
import { telHref } from "@/utils/phone";
import { MessageStatusBadge } from "./message-table";

type MessageDetailsDialogProps = {
  message: ContactMessageDTO;
  open: boolean;
  onClose: () => void;
  onMark: (answered: boolean) => void;
  onPhone: (phone: string) => Promise<unknown>;
  isMarking: boolean;
  onBook: () => void;
  onDelete: () => void;
};

const PANEL_ID = "message-answer";
const LINK = "break-all underline underline-offset-4 hover:no-underline";

/** One message, and its answer ready to be written. */
export function MessageDetailsDialog({ message, open, onClose, onMark, onPhone, isMarking, onBook, onDelete }: MessageDetailsDialogProps) {
  const { t } = useTranslation("contactMessages");
  const { t: tc } = useTranslation();
  const format = useFormatters();
  const hasKeyboard = useMediaQuery("(hover: hover) and (pointer: fine)");
  const { name, email, phone, answeredAt, createdAt } = message;

  /** On the answer, after its first lines. A telephone would open its keyboard over the message to read. */
  const focusAnswer = (event: Event) => {
    const field = document.getElementById(answerTextId(PANEL_ID));
    if (!hasKeyboard || !(field instanceof HTMLTextAreaElement)) return;
    event.preventDefault();
    field.focus({ preventScroll: true });
    field.setSelectionRange(field.value.length, field.value.length);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-2xl" closeLabel={tc("actions.close")} onOpenAutoFocus={focusAnswer}>
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            {t("details.title", { name })}
            <MessageStatusBadge message={message} />
          </DialogTitle>
          <DialogDescription>
            {t("details.received", { date: format.dateTime(createdAt) })}
            {answeredAt && ` · ${t("details.answered", { date: format.dateTime(answeredAt) })}`}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid gap-6">
          <div className="grid gap-4">
            <p className="rounded-md border bg-muted px-3.5 py-3 text-13 leading-relaxed break-words whitespace-pre-wrap">
              {message.message}
            </p>
            <DetailList
              items={[
                {
                  label: t("details.email"),
                  value: (
                    <a href={`mailto:${email}`} className={LINK}>
                      {email}
                    </a>
                  ),
                },
                {
                  label: t("details.phone"),
                  value: phone ? (
                    <a href={telHref(phone)} className={LINK}>
                      {phone}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">{t("details.noPhone")}</span>
                  ),
                },
              ]}
            />
          </div>
          <AnswerPanel
            id={PANEL_ID}
            person={message}
            write={(locale) => messageAnswer(message, locale)}
            onPhone={onPhone}
            hint={answeredAt ? undefined : t("details.thenMark")}
          />
        </DialogBody>
        <DialogFooter>
          <Button
            variant="outline"
            size="icon"
            className="text-destructive hover:text-destructive max-sm:flex-none! sm:mr-auto"
            aria-label={t("actions.delete")}
            onClick={onDelete}
          >
            <Trash2 aria-hidden="true" />
          </Button>
          <Button variant="outline" className="max-sm:basis-auto!" onClick={onBook}>
            <CalendarPlus aria-hidden="true" />
            {t("actions.book")}
          </Button>
          <Button
            variant={answeredAt ? "outline" : "default"}
            className="max-sm:order-first max-sm:basis-full!"
            isLoading={isMarking}
            onClick={() => onMark(!answeredAt)}
          >
            {answeredAt ? <Undo2 aria-hidden="true" /> : <Check aria-hidden="true" />}
            {t(answeredAt ? "actions.reopen" : "actions.mark")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
