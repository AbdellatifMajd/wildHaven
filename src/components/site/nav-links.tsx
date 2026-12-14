"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV } from "./content";

export function NavLinks() {
  const pathname = usePathname();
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
