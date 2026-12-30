"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { usePermissions } from "@/hooks/use-permissions";
import { useGetWaitingQuery, type Waiting } from "@/store/api/bookings-api";
import { findNavItem } from "./nav-config";

const MINUTE = 60_000;
const NOTHING: Waiting = { bookings: 0, messages: 0, reviews: 0 };

/** Requests and messages without an answer, reviews to read: counted again every minute while the tab is on the screen. */
export function useWaiting() {
  const { t } = useTranslation("bookings");
  const { can } = usePermissions();
  const { data: counts = NOTHING } = useGetWaitingQuery(undefined, {
    skip: !can("bookings.manage"),
    pollingInterval: MINUTE,
    skipPollingIfUnfocused: true,
  });

  /** "3 demandes en attente", null when there is none. */
  const textOf = (kind: keyof Waiting) => (counts[kind] > 0 ? t(`waiting.${kind}`, { count: counts[kind] }) : null);
  return {
    counts,
    textOf,
    total: counts.bookings + counts.messages + counts.reviews,
    text: [textOf("bookings"), textOf("messages"), textOf("reviews")].filter(Boolean).join(", "),
  };
}

/**
 * Title of the tab: "(3) Réservations · Wild Haven", in the language of the dashboard. Next.js writes
 * the English title of a page when it opens: this one is put back.
 */
export function useTabTitle(total: number) {
  const { t } = useTranslation();
  const item = findNavItem(usePathname());
  const title = item && `${total > 0 ? `(${total}) ` : ""}${t(`nav.items.${item.key}`)} · ${t("app.name")}`;

  useEffect(() => {
    if (!title) return;
    const write = () => {
      if (document.title !== title) document.title = title;
    };
    write();
    const observer = new MutationObserver(write);
    observer.observe(document.head, { childList: true, characterData: true, subtree: true });
    return () => observer.disconnect();
  }, [title]);
}
