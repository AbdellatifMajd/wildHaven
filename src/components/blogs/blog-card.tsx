"use client";

import Link from "next/link";
import { CalendarDays, UserRound } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AppImage } from "@/components/shared/app-image";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { BLOG_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import type { BlogDTO } from "@/types/entities";

type BlogCardProps = { blog: BlogDTO; editHref: string; actions: readonly RowAction[] };

export function BlogCard({ blog, editHref, actions }: BlogCardProps) {
  const { t } = useTranslation("blogs");
  const format = useFormatters();

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border bg-card shadow-xs transition-shadow hover:shadow-sm">
      <div className="relative aspect-[16/9] bg-muted">
        <AppImage
          src={blog.coverImage}
          alt={blog.title}
          fallbackLabel={t("card.noCover")}
          sizes="(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />
        <div className="absolute top-2.5 left-2.5">
          <StatusBadge tone={BLOG_TONES[blog.status]}>{t(`status.${blog.status}`)}</StatusBadge>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="line-clamp-2 text-sm leading-snug font-semibold">
            <Link
              href={editHref}
              className="rounded-sm hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            >
              {blog.title}
            </Link>
          </h2>
          <RowActions label={t("card.actionsFor", { title: blog.title })} actions={actions} />
        </div>

        <div className="mt-auto grid gap-1.5 border-t pt-3 text-xs text-muted-foreground">
          {blog.author && (
            <span className="flex items-center gap-1.5">
              <UserRound className="size-3.5" aria-hidden="true" />
              {t("card.by", { name: blog.author.name })}
            </span>
          )}
          <span className="flex items-center gap-1.5">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {blog.publishedAt
              ? t("card.publishedOn", { date: format.date(blog.publishedAt) })
              : t("card.notPublished")}
          </span>
        </div>
      </div>
    </article>
  );
}
