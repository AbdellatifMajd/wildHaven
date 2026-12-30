"use client";

import { useTranslation } from "react-i18next";
import { currentMessageAnswer } from "@/components/bookings/answer";
import { AnswerLinks } from "@/components/bookings/answer-links";
import { RowActions } from "@/components/shared/row-actions";
import { useFormatters } from "@/hooks/use-formatters";
import { summaryOf } from "./list-config";
import { MessageStatusBadge, type MessageListProps } from "./message-table";

/** The messages on a phone: everything is on the screen, nothing slides sideways. */
export function MessageCards({ messages, onOpen, actionsFor }: MessageListProps) {
  const { t } = useTranslation("contactMessages");
  const format = useFormatters();

  return (
    <ul className="grid gap-3">
      {messages.map((message) => (
        <li key={message.id} className="grid gap-3 rounded-md border p-3">
          <div className="flex items-start justify-between gap-3">
            <button
              type="button"
              onClick={() => onOpen(message.id)}
              className="min-h-11 min-w-0 rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span className="block text-sm font-medium break-words underline-offset-4 hover:underline">{message.name}</span>
              <span className="block text-xs text-muted-foreground tabular-nums">
                {t("details.received", { date: format.dateTime(message.createdAt) })}
              </span>
            </button>
            <MessageStatusBadge message={message} />
          </div>
          <p className="text-13 break-words text-foreground-secondary">{summaryOf(message, 160)}</p>
          <div className="flex items-center gap-2">
            <AnswerLinks person={message} answer={currentMessageAnswer(message)} size="short" />
            <RowActions
              className="ml-auto"
              label={t("actions.actionsFor", { name: message.name })}
              actions={actionsFor(message)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
