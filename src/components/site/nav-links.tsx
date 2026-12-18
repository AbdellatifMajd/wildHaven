"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./content";
import { getDictionary, localePath, splitLocale, type Locale } from "./i18n";

function NavLinkList({ locale, pathname }: { locale: Locale; pathname?: string }) {
  const dict = getDictionary(locale);
  // "/fr/treks" and "/treks" are both the "Treks" page.
  const current = pathname === undefined ? undefined : splitLocale(pathname).path;
  return (
    <div className="nav-links">
      {NAV.map((item) => (
        <Link
          key={item.href}
          href={localePath(locale, item.href)}
          aria-current={current === item.href ? "page" : undefined}
        >
          {dict.nav[item.key]}
        </Link>
      ))}
    </div>
  );
}

export function NavLinks({ locale }: { locale: Locale }) {
  return <NavLinkList locale={locale} pathname={usePathname()} />;
}

/**
 * The same links without the current page marked. With Cache Components,
 * usePathname() suspends on pages whose slug is only known at request time
 * (/treks/<slug>): this is the <Suspense> fallback meanwhile.
 */
export function NavLinksFallback({ locale }: { locale: Locale }) {
  return <NavLinkList locale={locale} />;
}
