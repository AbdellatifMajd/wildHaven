"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, CalendarCheck, Compass, Mail, type LucideIcon } from "lucide-react";
import { useTranslation } from "react-i18next";
import { participantCount } from "@/components/bookings/list-config";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/states";
import { BOOKING_TONES, StatusBadge } from "@/components/shared/status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormatters } from "@/hooks/use-formatters";
import { usePermissions } from "@/hooks/use-permissions";
import { useGetBookingsQuery } from "@/store/api/bookings-api";
import { useGetContactMessagesQuery } from "@/store/api/contact-messages-api";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import type { BookingDTO } from "@/types/entities";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const LIST_SIZE = 5;

/** Midnight UTC today: booking dates are `@db.Date` values serialised at midnight UTC. */
const startOfTodayUtc = () => {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
};

/**
 * Landing page of the dashboard: what needs attention (new booking requests,
 * recent messages), what is coming (confirmed trips) and what the site shows.
 * Each block is shown only to roles that may open the matching module.
 */
export function OverviewView() {
  const { t } = useTranslation("overview");
  const { user, can } = usePermissions();
  const showBookings = can("bookings.manage");
  const showMessages = can("contactMessages.manage");

  const bookings = useGetBookingsQuery(undefined, { skip: !showBookings });
  const messages = useGetContactMessagesQuery(undefined, { skip: !showMessages });
  const experiences = useGetExperiencesQuery();
  // Fixed for the life of the page: counts must not change between renders.
  const [now] = useState(() => ({ time: Date.now(), today: startOfTodayUtc() }));

  const pending = bookings.data?.filter((booking) => booking.status === "PENDING") ?? [];
  const recentMessages = messages.data?.filter((m) => now.time - new Date(m.createdAt).getTime() < WEEK_MS) ?? [];
  const published = experiences.data?.filter((experience) => experience.published) ?? [];
  const hidden = (experiences.data?.length ?? 0) - published.length;

  const upcoming = (bookings.data ?? [])
    .filter((booking) => booking.status === "CONFIRMED" && new Date(booking.date).getTime() >= now.today)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, LIST_SIZE);
  const latest = [...(bookings.data ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, LIST_SIZE);

  return (
    <>
      <PageHeader title={t("title")} description={user ? t("greeting", { name: user.name }) : undefined} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {showBookings && (
          <StatCard
            icon={CalendarCheck}
            href="/admin/bookings"
            label={t("stats.pending")}
            value={pending.length}
            hint={t(pending.length > 0 ? "stats.pendingHint" : "stats.pendingNone")}
            loading={bookings.isLoading}
            error={bookings.isError}
            highlight={pending.length > 0}
          />
        )}
        {showMessages && (
          <StatCard
            icon={Mail}
            href="/admin/contact-messages"
            label={t("stats.messages")}
            value={recentMessages.length}
            hint={t("stats.messagesHint", { count: messages.data?.length ?? 0 })}
            loading={messages.isLoading}
            error={messages.isError}
          />
        )}
        <StatCard
          icon={Compass}
          href="/admin/experiences"
          label={t("stats.published")}
          value={published.length}
          hint={t("stats.publishedHint", { count: hidden })}
          loading={experiences.isLoading}
          error={experiences.isError}
        />
      </div>

      {showBookings && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Panel title={t("upcoming.title")} description={t("upcoming.description")} href="/admin/bookings" linkLabel={t("seeAll")}>
            <BookingList
              query={bookings}
              items={upcoming}
              empty={t("upcoming.empty")}
              render={(booking) => <UpcomingRow booking={booking} />}
            />
          </Panel>
          <Panel title={t("latest.title")} description={t("latest.description")} href="/admin/bookings" linkLabel={t("seeAll")}>
            <BookingList
              query={bookings}
              items={latest}
              empty={t("latest.empty")}
              render={(booking) => <LatestRow booking={booking} />}
            />
          </Panel>
        </div>
      )}
    </>
  );
}

type StatCardProps = {
  icon: LucideIcon;
  href: string;
  label: string;
  value: number;
  hint: string;
  loading: boolean;
  error: boolean;
  highlight?: boolean;
};

function StatCard({ icon: Icon, href, label, value, hint, loading, error, highlight = false }: StatCardProps) {
  const format = useFormatters();
  const { t } = useTranslation("overview");
  return (
    <Link
      href={href}
      className="group flex min-w-0 flex-col gap-2 rounded-md border bg-card p-4 transition-colors duration-150 outline-none hover:bg-accent/60 focus-visible:ring-[3px] focus-visible:ring-ring/40"
    >
      <span className="flex items-center gap-2 text-13 font-medium text-muted-foreground">
        <Icon className="size-4" aria-hidden="true" />
        {label}
        <ArrowRight
          className="ml-auto size-4 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
          aria-hidden="true"
        />
      </span>
      {loading ? (
        <Skeleton className="h-8 w-12" />
      ) : (
        <span className="flex items-center gap-2">
          <span className="text-2xl font-semibold tabular-nums">{error ? "—" : format.number(value)}</span>
          {highlight && !error && <StatusBadge tone="warning">{t("stats.toHandle")}</StatusBadge>}
        </span>
      )}
      <span className="text-13 text-muted-foreground">{error ? t("loadError") : hint}</span>
    </Link>
  );
}

function Panel({
  title,
  description,
  href,
  linkLabel,
  children,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
  children: ReactNode;
}) {
  return (
    <section className="flex min-w-0 flex-col rounded-md border bg-card">
      <div className="flex items-start justify-between gap-3 border-b px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-15 font-semibold">{title}</h2>
          <p className="text-13 text-muted-foreground">{description}</p>
        </div>
        <Link
          href={href}
          className="shrink-0 rounded-sm text-13 font-medium whitespace-nowrap text-foreground-secondary outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          {linkLabel}
        </Link>
      </div>
      {children}
    </section>
  );
}

type BookingsQuery = { isLoading: boolean; isError: boolean; refetch: () => unknown };

function BookingList({
  query,
  items,
  empty,
  render,
}: {
  query: BookingsQuery;
  items: readonly BookingDTO[];
  empty: string;
  render: (booking: BookingDTO) => ReactNode;
}) {
  if (query.isLoading) {
    return (
      <div className="space-y-3 p-4">
        {Array.from({ length: 3 }, (_, index) => (
          <Skeleton key={index} className="h-9 w-full" />
        ))}
      </div>
    );
  }
  if (query.isError) {
    return (
      <div className="p-4">
        <ErrorState onRetry={() => void query.refetch()} />
      </div>
    );
  }
  if (items.length === 0) return <p className="px-4 py-6 text-13 text-muted-foreground">{empty}</p>;
  return (
    <ul className="divide-y">
      {items.map((booking) => (
        <li key={booking.id}>{render(booking)}</li>
      ))}
    </ul>
  );
}

function UpcomingRow({ booking }: { booking: BookingDTO }) {
  const format = useFormatters();
  const { t } = useTranslation("overview");
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="w-24 shrink-0 text-13 font-medium tabular-nums">{format.calendarDate(booking.date)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-13 font-medium">{booking.experience.title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {booking.fullName} · {t("guests", { count: participantCount(booking) })}
        </span>
      </span>
    </div>
  );
}

function LatestRow({ booking }: { booking: BookingDTO }) {
  const format = useFormatters();
  const { t } = useTranslation("bookings");
  return (
    <div className="flex items-center gap-3 px-4 py-2.5">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-13 font-medium">
          {booking.fullName} <span className="font-normal text-muted-foreground">· {booking.reference}</span>
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {booking.experience.title} · {format.calendarDate(booking.date)}
        </span>
      </span>
      <StatusBadge tone={BOOKING_TONES[booking.status]}>{t(`status.${booking.status}`)}</StatusBadge>
    </div>
  );
}
