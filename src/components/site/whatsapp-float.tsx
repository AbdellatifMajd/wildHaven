"use client";

import { usePathname } from "next/navigation";
import { whatsappUrl } from "@/utils/phone";
import { getDictionary, splitLocale, type Locale } from "./i18n";

/** Floating WhatsApp button. The booking page has its own, which sends the full message. */
export function WhatsappFloat({ number, locale }: { number: string; locale: Locale }) {
  const pathname = usePathname();
  const dict = getDictionary(locale);
  if (!number || splitLocale(pathname).path === "/book") return null;
  return (
    <a
      className="wa-float"
      href={whatsappUrl(number, dict.whatsappHello)}
      target="_blank"
      rel="noopener"
      aria-label={dict.whatsappLabel}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5Z" />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
}
