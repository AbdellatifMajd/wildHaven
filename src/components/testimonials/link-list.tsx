"use client";

import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@/components/shared/data-table";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { Button } from "@/components/ui/button";
import { useFormatters } from "@/hooks/use-formatters";
import type { SortState } from "@/hooks/use-list-controls";
import { useTripName } from "@/hooks/use-trip-name";
import type { ReviewInviteDTO } from "@/types/entities";
import { personOf, type LinkSortKey } from "./list-config";
import { LinkBadge } from "./state-badges";

type LinkListProps = {
  links: readonly ReviewInviteDTO[];
  /** What to do next with a link: send it, or read the review it brought. */
  mainActionFor: (link: ReviewInviteDTO) => RowAction | undefined;
  actionsFor: (link: ReviewInviteDTO) => RowAction[];
};

type LinkTableProps = LinkListProps & {
  sort: SortState<LinkSortKey>;
  onSort: (key: LinkSortKey) => void;
};

/** The booking behind a link, under the first name. */
function BookingName({ link: { booking } }: { link: ReviewInviteDTO }) {
  return (
    booking && (
      <span className="block text-xs wrap-anywhere text-muted-foreground tabular-nums">
        {booking.fullName} · {booking.reference}
      </span>
    )
  );
}

function MainAction({ action }: { action: RowAction | undefined }) {
  if (!action) return null;
  const { label, icon: Icon, onSelect } = action;
  return (
    <Button variant="outline" size="sm" onClick={onSelect}>
      {Icon && <Icon aria-hidden="true" />}
      {label}
    </Button>
  );
}

export function LinkTable({ links, mainActionFor, actionsFor, sort, onSort }: LinkTableProps) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const format = useFormatters();
  const tripOf = useTripName();

  const columns: Column<ReviewInviteDTO, LinkSortKey>[] = [
    {
      id: "person",
      header: t("links.columns.person"),
      sortKey: "person",
      cell: (link) => (
        <div className="max-w-52">
          <span className="font-medium wrap-anywhere">{personOf(link)}</span>
          <BookingName link={link} />
        </div>
      ),
    },
    {
      id: "experience",
      header: t("links.columns.experience"),
      className: "hidden @2xl:table-cell",
      cell: (link) => <p className="max-w-56 break-words">{tripOf(link).title}</p>,
    },
    { id: "state", header: t("links.columns.state"), cell: (link) => <LinkBadge link={link} /> },
    {
      id: "createdAt",
      header: t("links.columns.createdAt"),
      sortKey: "createdAt",
      className: "hidden @4xl:table-cell",
      cell: (link) => <span className="whitespace-nowrap text-muted-foreground tabular-nums">{format.date(link.createdAt)}</span>,
    },
    {
      id: "expiresAt",
      header: t("links.columns.expiresAt"),
      className: "hidden @4xl:table-cell",
      cell: (link) => (
        <span className="whitespace-nowrap text-muted-foreground tabular-nums">
          {link.state === "active" || link.state === "expired" ? format.date(link.expiresAt) : "–"}
        </span>
      ),
    },
    {
      id: "next",
      header: t("links.actions.send"),
      hideHeader: true,
      cell: (link) => <MainAction action={mainActionFor(link)} />,
    },
    {
      id: "actions",
      header: tc("table.actions"),
      hideHeader: true,
      className: "w-10 text-right",
      cell: (link) => <RowActions label={t("links.actions.actionsFor", { name: personOf(link) })} actions={actionsFor(link)} />,
    },
  ];

  return (
    <div className="@container">
      <DataTable caption={t("tabs.links")} columns={columns} rows={links} getRowId={({ id }) => id} sort={sort} onSort={onSort} />
    </div>
  );
}

/** The links on a phone. */
export function LinkCards({ links, mainActionFor, actionsFor }: LinkListProps) {
  const { t } = useTranslation("testimonials");
  const format = useFormatters();
  const tripOf = useTripName();

  return (
    <ul className="grid gap-3">
      {links.map((link) => (
        <li key={link.id} className="grid gap-3 rounded-md border p-3">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 text-sm font-medium wrap-anywhere">
              {personOf(link)}
              <span className="font-normal">
                <BookingName link={link} />
              </span>
            </p>
            <LinkBadge link={link} />
          </div>
          <div className="text-13">
            <p className="break-words">{tripOf(link).title}</p>
            <p className="text-xs text-muted-foreground tabular-nums">
              {link.state === "active"
                ? t("links.until", { date: format.date(link.expiresAt) })
                : t("links.created", { date: format.date(link.createdAt) })}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <MainAction action={mainActionFor(link)} />
            <RowActions
              className="ml-auto"
              label={t("links.actions.actionsFor", { name: personOf(link) })}
              actions={actionsFor(link)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
