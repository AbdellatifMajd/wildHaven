"use client";

import Link from "next/link";
import { Clock, Images } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/badge";
import { AppImage } from "@/components/shared/app-image";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { publicationTone, StatusBadge } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import type { ExperienceDTO } from "@/types/entities";
import { toImageList } from "@/utils/images";

type ExperienceCardProps = {
  experience: ExperienceDTO;
  /** Present only for roles allowed to edit. */
  editHref?: string;
  actions: readonly RowAction[];
};

export function ExperienceCard({ experience, editHref, actions }: ExperienceCardProps) {
  const { t } = useTranslation("experiences");
  const format = useFormatters();
  const images = toImageList(experience.images);
  const cover = images[0] ?? experience.ogImage;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border bg-card shadow-xs transition-shadow hover:shadow-sm">
      <div className="relative aspect-[4/3] bg-muted">
        <AppImage
          src={cover}
          alt={experience.title}
          fallbackLabel={t("card.noImage")}
          sizes="(min-width: 1536px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        />
        <Badge tone="outline" className="absolute top-2.5 left-2.5 bg-card/95">
          {t(`types.${experience.type}`)}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h2 className="line-clamp-2 text-sm leading-snug font-semibold">
            {editHref ? (
              <Link
                href={editHref}
                className="rounded-sm hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                {experience.title}
              </Link>
            ) : (
              experience.title
            )}
          </h2>
          <RowActions label={t("card.actionsFor", { title: experience.title })} actions={actions} />
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="size-3.5" aria-hidden="true" />
            {experience.duration}
          </span>
          <span className="flex items-center gap-1">
            <Images className="size-3.5" aria-hidden="true" />
            {t("card.photos", { count: images.length })}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 border-t pt-3">
          <p className="text-xs text-muted-foreground">
            {t("card.from")}
            <span className="block text-base font-semibold text-foreground tabular-nums">
              {format.price(experience.priceFrom)}
            </span>
          </p>
          <StatusBadge tone={publicationTone(experience.published)}>
            {t(experience.published ? "status.published" : "status.draft")}
          </StatusBadge>
        </div>
      </div>
    </article>
  );
}
