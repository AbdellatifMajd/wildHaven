"use client";

import { useState } from "react";
import Image from "next/image";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { DetailList } from "@/components/shared/detail-list";
import { FormField } from "@/components/shared/form-field";
import type { RowAction } from "@/components/shared/row-actions";
import { StarRating } from "@/components/shared/star-rating";
import { isLocale } from "@/components/site/i18n/config";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFormatters } from "@/hooks/use-formatters";
import { reviewState } from "@/modules/testimonials/testimonial.rules";
import type { UpdateTestimonialInput } from "@/modules/testimonials/testimonial.schema";
import type { TestimonialDTO } from "@/types/entities";
import { cn } from "@/utils/cn";
import { toImageList } from "@/utils/images";
import { fieldA11y } from "@/utils/validation";
import { ExperienceSelect } from "./experience-select";
import { GENERAL } from "./list-config";
import { ReviewBadge } from "./state-badges";

type ReviewDetailsDialogProps = {
  review: TestimonialDTO;
  open: boolean;
  onClose: () => void;
  /** Publish, refuse, put back to read: those that this review allows. */
  actions: readonly RowAction[];
  /** True once it is done. */
  onChange: (review: TestimonialDTO, change: UpdateTestimonialInput) => Promise<boolean>;
};

/** The window itself takes the focus: on the list of the trips, one letter typed would choose another trip. */
function focusWindow(event: Event) {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement) event.currentTarget.focus();
}

/** One review: its words and its photos, where it comes from, and the trip it is about. */
export function ReviewDetailsDialog({ review, open, onClose, actions, onChange }: ReviewDetailsDialogProps) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const format = useFormatters();

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-xl" closeLabel={tc("actions.close")} onOpenAutoFocus={focusWindow}>
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 wrap-anywhere">
            {t("details.title", { name: review.authorName })}
            <ReviewBadge review={review} />
          </DialogTitle>
          <DialogDescription className="tabular-nums">
            {t("details.received", { date: format.dateTime(review.createdAt) })}
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="grid content-start gap-6">
          <Words review={review} />
          <Facts review={review} />
          <Trip review={review} onChange={onChange} />
        </DialogBody>
        {actions.length > 0 && (
          <DialogFooter>
            {actions.map(({ key, label, icon: Icon, onSelect, disabled }) => (
              <Button
                key={key}
                variant={key === "publish" ? "default" : "outline"}
                // The main button is the last one of the row, and the first one on a phone.
                className={cn("max-sm:basis-full!", key !== "publish" && "sm:order-first")}
                disabled={disabled}
                onClick={onSelect}
              >
                {Icon && <Icon aria-hidden="true" />}
                {label}
              </Button>
            ))}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** What the site will show, word for word. */
function Words({ review }: { review: TestimonialDTO }) {
  const { t } = useTranslation("testimonials");
  const photos = toImageList(review.photos);

  return (
    <div className="grid gap-3">
      <StarRating value={review.rating} />
      <blockquote lang={review.locale ?? undefined} className="text-sm whitespace-pre-wrap wrap-anywhere">
        {review.content}
      </blockquote>
      {photos.length > 0 && (
        <ul className="grid grid-cols-3 gap-2">
          {photos.map((src, index) => (
            <li key={src}>
              <a
                href={src}
                target="_blank"
                rel="noopener"
                className="relative block aspect-square overflow-hidden rounded-md border outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {/* The photo itself: a smaller copy would stay in the cache of the server after a refusal. */}
                <Image src={src} alt={t("details.photo", { number: index + 1 })} fill unoptimized className="object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {reviewState(review) === "PENDING" && (
        <p className="text-xs text-muted-foreground">
          {t("details.untouched")} {t("fairness")}
        </p>
      )}
    </div>
  );
}

function Facts({ review: { country, locale, origin, invite, rejectionReason } }: { review: TestimonialDTO }) {
  const { t } = useTranslation("testimonials");
  const { t: tContent } = useTranslation("content");
  const format = useFormatters();

  return (
    <DetailList
      items={[
        ...(rejectionReason ? [{ label: t("details.reason"), value: t(`refusal.reasons.${rejectionReason}`), wide: true }] : []),
        { label: t("details.country"), value: country ?? t("details.unknown") },
        {
          label: t("details.language"),
          value: isLocale(locale) ? tContent(`languages.${locale}`) : t("details.unknown"),
        },
        { label: t("details.origin"), value: t(`details.origins.${origin ?? "UNKNOWN"}`) },
        ...(invite
          ? [
              {
                label: t("details.link"),
                value: (
                  <>
                    {t("details.linkFor", { name: invite.recipient, date: format.date(invite.createdAt) })}
                    {invite.booking && (
                      <span className="block text-xs text-muted-foreground">
                        {t("details.booking", { reference: invite.booking.reference, name: invite.booking.fullName })}
                      </span>
                    )}
                  </>
                ),
              },
            ]
          : []),
      ]}
    />
  );
}

/** The only thing that the team may correct: a link made for the wrong trip, a card that names none. */
function Trip({ review, onChange }: Pick<ReviewDetailsDialogProps, "review" | "onChange">) {
  const { t } = useTranslation("testimonials");
  /** Shown while it is being saved. */
  const [chosen, setChosen] = useState<string | null>(null);
  const id = "review-experience";

  const save = async (value: string) => {
    setChosen(value);
    if (await onChange(review, { experienceId: value === GENERAL ? null : value })) toast.success(t("toasts.tripSaved"));
    setChosen(null);
  };

  return (
    <FormField id={id} label={t("details.experience")} hint={t("details.experienceHint")}>
      <ExperienceSelect
        {...fieldA11y(id, { hint: true })}
        value={chosen ?? review.experienceId ?? GENERAL}
        onChange={(value) => void save(value)}
        disabled={chosen !== null}
        hasGeneral
      />
    </FormField>
  );
}
