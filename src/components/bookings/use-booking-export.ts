"use client";

import { useTranslation } from "react-i18next";
import { isLocale } from "@/components/site/i18n/config";
import { useTripName } from "@/hooks/use-trip-name";
import type { BookingDTO } from "@/types/entities";
import { downloadCsv, toCsv } from "./spreadsheet";

/** "2027-05-15", that every spreadsheet reads as a date. */
const localDay = (value: string | number) => new Date(value).toLocaleDateString("sv-SE");

/** Saves bookings as a file for Excel, with the words of the dashboard. */
export function useBookingExport() {
  const { t, i18n } = useTranslation("bookings");
  const { t: tContent } = useTranslation("content");
  const tripOf = useTripName();

  const columns: [string, (booking: BookingDTO) => string | number][] = [
    [t("details.reference"), ({ reference }) => reference],
    [t("columns.createdAt"), ({ createdAt }) => localDay(createdAt)],
    [t("columns.status"), ({ status }) => t(`status.${status}`)],
    [t("details.name"), ({ fullName }) => fullName],
    [t("details.phone"), ({ phone }) => phone],
    [t("details.email"), ({ email }) => email],
    [t("details.language"), ({ locale }) => (isLocale(locale) ? tContent(`languages.${locale}`) : "")],
    [t("columns.experience"), (booking) => tripOf(booking).title],
    [t("add.formula"), (booking) => tripOf(booking).formula ?? ""],
    [t("columns.date"), ({ date }) => date.slice(0, 10)],
    [t("add.adults"), ({ adults }) => adults],
    [t("add.children"), ({ children }) => children],
    [t("details.message"), ({ message }) => message ?? ""],
    [t("note.label"), ({ teamNote }) => teamNote ?? ""],
  ];

  return (bookings: readonly BookingDTO[]) => {
    const rows = bookings.map((booking) => columns.map(([, read]) => read(booking)));
    // A French spreadsheet expects semicolons, an English one commas.
    const csv = toCsv([columns.map(([name]) => name), ...rows], i18n.language === "en" ? "," : ";");
    downloadCsv(`${t("export.file")}-${localDay(Date.now())}.csv`, csv);
  };
}
