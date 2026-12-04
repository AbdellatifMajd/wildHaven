"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
import { AppImage } from "@/components/shared/app-image";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { BLOG_TONES, StatusBadge } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import type { BlogDTO } from "@/types/entities";

type BlogCardProps = { blog: BlogDTO; editHref: string; actions: readonly RowAction[] };

/** 16:9 cover, title, author, publication date and status. */
export function BlogCard({ blog, editHref, actions }: BlogCardProps) {
  const { t } = useTranslation("blogs");
  const format = useFormatters();

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-md border bg-card">
      <div className="relative aspect-video border-b bg-muted">
        <AppImage
          src={blog.coverImage}
          alt={blog.title}
          fallbackLabel={t("card.noCover")}
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 40vw, 100vw"
        />
      </div>

      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start justify-between gap-2">
          <h2 className="line-clamp-2 pt-0.5 text-sm leading-snug font-semibold">
            <Link
              href={editHref}
              className="rounded-sm outline-none hover:underline hover:underline-offset-2 focus-visible:ring-[3px] focus-visible:ring-ring/40"
            >
              {blog.title}
            </Link>
          </h2>
          <RowActions
            label={t("card.actionsFor", { title: blog.title })}
            actions={actions}
            className="-mt-0.5 -mr-1"
          />
        </div>

        {blog.author && (
          <p className="mt-1 truncate text-13 text-muted-foreground">
            {t("card.by", { name: blog.author.name })}
          </p>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="truncate text-13 text-muted-foreground">
            {blog.publishedAt
              ? t("card.publishedOn", { date: format.date(blog.publishedAt) })
              : t("card.notPublished")}
          </p>
          <StatusBadge tone={BLOG_TONES[blog.status]}>{t(`status.${blog.status}`)}</StatusBadge>
        </div>
      </div>
    </article>
  );
}
