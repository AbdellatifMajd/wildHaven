"use client";

import { usePathname } from "next/navigation";
import { useId } from "react";
import { whatsappNumbers, whatsappUrl } from "@/utils/phone";
import { getDictionary, splitLocale, type Locale } from "./i18n";

/** Floating WhatsApp button. The booking page has its own, which sends the full message. */
export function WhatsappFloat({ number, second, locale }: { number: string; second?: string; locale: Locale }) {
  const pathname = usePathname();
  const menuId = useId();
  const dict = getDictionary(locale);
  const numbers = whatsappNumbers(number, second);
  const [first] = numbers;
  if (!first || splitLocale(pathname).path === "/book") return null;

  const content = (
    <>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5Z" />
      </svg>
      <span>WhatsApp</span>
    </>
  );
  if (numbers.length === 1) {
    return (
      <a className="wa-float" href={whatsappUrl(first, dict.whatsappHello)}
        target="_blank" rel="noopener" aria-label={dict.whatsappLabel}>
        {content}
      </a>
    );
  }
  return (
    <>
      <button className="wa-float" type="button" popoverTarget={menuId} aria-label={dict.whatsappLabel}>
        {content}
      </button>
      <div id={menuId} popover="auto" className="wa-choices" role="group" aria-label={dict.whatsappLabel}>
        <strong>WhatsApp</strong>
        {numbers.map((value) => (
          <a key={value} href={whatsappUrl(value, dict.whatsappHello)} target="_blank" rel="noopener"
            onClick={(event) => event.currentTarget.parentElement?.hidePopover?.()}>
            {value}
          </a>
        ))}
      </div>
    </>
  );
}
