"use client";

import { useTranslation } from "react-i18next";
import { currentMessageAnswer } from "@/components/bookings/answer";
import { AnswerLinks } from "@/components/bookings/answer-links";
import { DataTable, type Column } from "@/components/shared/data-table";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import type { SortState } from "@/hooks/use-list-controls";
import type { ContactMessageDTO } from "@/types/entities";
import { statusOf, summaryOf, type ContactMessageSortKey, type MessageStatus } from "./list-config";

const TONES: Record<MessageStatus, StatusTone> = { waiting: "warning", answered: "success" };

export function MessageStatusBadge({ message }: { message: ContactMessageDTO }) {
  const { t } = useTranslation("contactMessages");
  const status = statusOf(message);
  return <StatusBadge tone={TONES[status]}>{t(`status.${status}`)}</StatusBadge>;
}

export type MessageListProps = {
  messages: readonly ContactMessageDTO[];
  onOpen: (id: string) => void;
  actionsFor: (message: ContactMessageDTO) => RowAction[];
};

type MessageTableProps = MessageListProps & {
  sort: SortState<ContactMessageSortKey>;
  onSort: (key: ContactMessageSortKey) => void;
};

export function MessageTable({ messages, onOpen, actionsFor, sort, onSort }: MessageTableProps) {
  const { t } = useTranslation("contactMessages");
  const { t: tc } = useTranslation();
  const format = useFormatters();

  const columns: Column<ContactMessageDTO, ContactMessageSortKey>[] = [
    {
      id: "sender",
      header: t("columns.sender"),
      sortKey: "sender",
      cell: (message) => (
        <div className="max-w-56 wrap-anywhere">
          <button
            type="button"
            onClick={() => onOpen(message.id)}
            className="block rounded-sm text-left font-medium underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            {message.name}
          </button>
          <p className="text-xs text-muted-foreground">{message.email}</p>
        </div>
      ),
    },
    {
      id: "message",
      header: t("columns.message"),
      className: "hidden @3xl:table-cell",
      cell: (message) => <p className="max-w-md break-words text-muted-foreground">{summaryOf(message, 160)}</p>,
    },
    {
      id: "status",
      header: t("columns.status"),
      cell: (message) => <MessageStatusBadge message={message} />,
    },
    {
      id: "receivedAt",
      header: t("columns.receivedAt"),
      sortKey: "createdAt",
      cell: (message) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">{format.dateTime(message.createdAt)}</span>
      ),
    },
    {
      id: "answer",
      header: t("columns.answer"),
      cell: (message) => (
        <div className="flex">
          <AnswerLinks person={message} answer={currentMessageAnswer(message)} size="icon" />
        </div>
      ),
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (message) => (
        <RowActions label={t("actions.actionsFor", { name: message.name })} actions={actionsFor(message)} />
      ),
    },
  ];

  return (
    <div className="@container">
      <DataTable
        caption={t("title")}
        columns={columns}
        rows={messages}
        getRowId={(message) => message.id}
        sort={sort}
        onSort={onSort}
      />
    </div>
  );
}
