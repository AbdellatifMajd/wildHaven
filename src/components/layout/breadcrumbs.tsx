"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/cn";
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
      <ol className="flex min-w-0 items-center gap-1 text-13">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            // There is no room for both on a phone, where the title just below says the second one.
            <li key={crumb.label} className={cn("flex min-w-0 items-center gap-1", index > 0 && "max-sm:sr-only")}>
              {index > 0 && (
                <ChevronRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              {last ? (
                <span aria-current="page" className="truncate font-medium text-foreground">
                  {crumb.label}
                </span>
              ) : (
                <Link
                  href={crumb.href ?? "#"}
                  className="truncate rounded-sm text-muted-foreground transition-colors duration-150 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40"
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
