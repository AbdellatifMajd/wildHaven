"use client";

import Link from "next/link";
import { useTranslation } from "react-i18next";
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

/** 16:9 image, title, type · number of days, starting price and publication status. */
export function ExperienceCard({ experience, editHref, actions }: ExperienceCardProps) {
  const { t } = useTranslation("experiences");
  const format = useFormatters();
  const cover = toImageList(experience.images)[0] ?? experience.ogImage;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-md border bg-card">
      <div className="relative aspect-video border-b bg-muted">
        <AppImage
          src={cover}
          alt={experience.imageAlt || experience.title}
          fallbackLabel={t("card.noImage")}
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 40vw, 100vw"
        />
      </div>

      <div className="flex flex-1 flex-col p-3">
        <div className="flex items-start justify-between gap-2">
          <h2 className="line-clamp-2 pt-0.5 text-sm leading-snug font-semibold">
            {editHref ? (
              <Link
                href={editHref}
                className="rounded-sm outline-none hover:underline hover:underline-offset-2 focus-visible:ring-[3px] focus-visible:ring-ring/40"
              >
                {experience.title}
              </Link>
            ) : (
              experience.title
            )}
          </h2>
          <RowActions
            label={t("card.actionsFor", { title: experience.title })}
            actions={actions}
            className="-mt-0.5 -mr-1"
          />
        </div>

        <p className="mt-1 truncate text-13 text-muted-foreground">
          {t(`types.${experience.type}`)} · {t("card.days", { count: experience.days })}
        </p>

        <div className="mt-auto flex items-center justify-between gap-2 pt-3">
          <p className="truncate text-13 text-muted-foreground">
            {/* 0 means that no price was given, never that the trip is free. */}
            {experience.priceFrom > 0 ? (
              <>
                {t("card.from")}{" "}
                <span className="font-semibold text-foreground tabular-nums">
                  {format.price(experience.priceFrom)}
                </span>
              </>
            ) : (
              t("card.noPrice")
            )}
          </p>
          <StatusBadge tone={publicationTone(experience.published)}>
            {t(experience.published ? "status.published" : "status.draft")}
          </StatusBadge>
        </div>
      </div>
    </article>
  );
}
