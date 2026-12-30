"use client";

import type { MouseEvent, ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALES, localePath, splitLocale, type Locale } from "./i18n/config";

/**
 * Links of the header that depend on the page shown: the current one is marked, the language links
 * lead to the same page, and "Book" to the form of the trip being read. Their texts come from the
 * server: no dictionary in the browser.
 */

export type NavItem = { href: string; label: string };
export type Languages = Readonly<Record<Locale, string>>;

/** The page itself, or the section it belongs to (/treks for /treks/mount-toubkal-trek). */
const currentOf = (path: string | undefined, href: string) =>
  path === href ? "page" : path?.startsWith(`${href}/`) ? "true" : undefined;

function NavLinkList({ items, locale, menuId, path }: NavLinksProps & { path?: string }) {
  // The page changes without a reload: the menu of the phones has to be closed.
  const closeMenu = menuId ? () => document.getElementById(menuId)?.hidePopover?.() : undefined;
  return (
    <ul className="nav-links">
      {items.map(({ href, label }) => (
        <li key={href}>
          <Link href={localePath(locale, href)} aria-current={currentOf(path, href)} onClick={closeMenu}>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

type NavLinksProps = {
  items: readonly NavItem[];
  locale: Locale;
  /** The menu these links are in, if any. */
  menuId?: string;
};

export function NavLinks(props: NavLinksProps) {
  return <NavLinkList {...props} path={splitLocale(usePathname()).path} />;
}
/** The same links while the address is not known yet (<Suspense> fallback). */
export const NavLinksFallback = (props: NavLinksProps) => <NavLinkList {...props} />;

type BookLinkProps = { locale: Locale; className: string; children: ReactNode };

/** "Book". From the page of a trip, this trip is already chosen in the form; on the form itself, nothing. */
export function BookLink({ locale, ...props }: BookLinkProps) {
  const { path } = splitLocale(usePathname());
  if (path === "/book") return null;
  const trip = /^\/(?:treks|excursions)\/([^/]+)$/.exec(path)?.[1];
  return <Link {...props} href={localePath(locale, trip ? `/book?trip=${trip}` : "/book")} prefetch />;
}
export const BookLinkFallback = ({ locale, ...props }: BookLinkProps) => <Link {...props} href={localePath(locale, "/book")} />;

/** The trip chosen in the booking form is in the address (?trip=…): it goes along to the other language. */
const keepQuery = ({ currentTarget }: MouseEvent<HTMLAnchorElement>) => {
  currentTarget.search = window.location.search;
};

/** Plain <a> links: changing language reloads the page, so <html lang> and every text change together. */
function LanguageList({ names, label, locale, path }: LanguageLinksProps & { path: string }) {
  return (
    <ul className="lang" aria-label={label}>
      {LOCALES.map((other) => (
        <li key={other}>
          <a
            href={localePath(other, path)}
            hrefLang={other}
            lang={other}
            // "EN, English": the letters on the screen are also what is said to a computer to click them.
            aria-label={`${other.toUpperCase()}, ${names[other]}`}
            aria-current={other === locale ? "true" : undefined}
            onClick={keepQuery}
          >
            {other.toUpperCase()}
          </a>
        </li>
      ))}
    </ul>
  );
}

type LanguageLinksProps = { names: Languages; label: string; locale: Locale };

export function LanguageLinks(props: LanguageLinksProps) {
  return <LanguageList {...props} path={splitLocale(usePathname()).path} />;
}
export const LanguageLinksFallback = (props: LanguageLinksProps) => <LanguageList {...props} path="/" />;
