"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { findNavItem } from "./nav-config";

type Crumb = { label: string; href?: string };

/** Module › sub-page, derived from the URL (/admin/<module>[/new | /<id>/edit]). */
export function Breadcrumbs() {
  const { t } = useTranslation();
  const pathname = usePathname();
  const item = findNavItem(pathname);
  if (!item) return null;

  const crumbs: Crumb[] = [{ label: t(`nav.items.${item.key}`), href: item.href }];
  if (pathname.endsWith("/new")) crumbs.push({ label: t("nav.new") });
  else if (pathname.endsWith("/edit")) crumbs.push({ label: t("nav.edit") });

  return (
    <nav aria-label={t("nav.breadcrumb")} className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={crumb.label} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />}
              {last ? (
                <span aria-current="page" className="truncate font-medium">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href ?? "#"}
                  className="truncate rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
