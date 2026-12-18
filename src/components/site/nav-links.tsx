"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./content";

function NavLinkList({ pathname }: { pathname?: string }) {
  return (
    <div className="nav-links">
      {NAV.map((item) => (
        <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
          {item.label}
        </Link>
      ))}
    </div>
  );
}

export function NavLinks() {
  return <NavLinkList pathname={usePathname()} />;
}

/**
 * The same links without the current page marked. With Cache Components,
 * usePathname() suspends on pages whose slug is only known at request time
 * (/excursions/<slug>, /treks/<slug>): this is the <Suspense> fallback meanwhile.
 */
export function NavLinksFallback() {
  return <NavLinkList />;
}
