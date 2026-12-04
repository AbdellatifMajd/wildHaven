"use client";

import { CircleCheck, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DetailList } from "@/components/shared/detail-list";
import { StarRating } from "@/components/shared/star-rating";
import { StatusBadge, TESTIMONIAL_TONES } from "@/components/shared/status-badge";
import { useFormatters } from "@/hooks/use-formatters";
import type { TestimonialDTO } from "@/types/entities";

type TestimonialDetailsDialogProps = {
  testimonial: TestimonialDTO | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApprove: (testimonial: TestimonialDTO) => void;
  onEdit: (testimonial: TestimonialDTO) => void;
  isApproving: boolean;
};

/** Full comment with its metadata. */
export function TestimonialDetailsDialog({
  testimonial,
  open,
  onOpenChange,
  onApprove,
  onEdit,
  isApproving,
}: TestimonialDetailsDialogProps) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const format = useFormatters();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" closeLabel={tc("actions.close")}>
        {testimonial && (
          <>
            <DialogHeader>
              <DialogTitle>{t("details.title", { name: testimonial.authorName })}</DialogTitle>
              <DialogDescription>
                {t("details.description", { date: format.dateTime(testimonial.createdAt) })}
              </DialogDescription>
            </DialogHeader>

            <DialogBody className="grid gap-5">
              <DetailList
                items={[
                  { label: t("details.rating"), value: <StarRating value={testimonial.rating} /> },
                  {
                    label: t("details.status"),
                    value: (
                      <StatusBadge tone={TESTIMONIAL_TONES[testimonial.status]}>
                        {t(`status.${testimonial.status}`)}
                      </StatusBadge>
                    ),
                  },
                  {
                    label: t("details.country"),
                    value: testimonial.country || (
                      <span className="text-muted-foreground">{t("details.noCountry")}</span>
                    ),
                  },
                  {
                    label: t("details.experience"),
                    value: testimonial.experience?.title ?? (
                      <span className="text-muted-foreground">{t("general")}</span>
                    ),
                  },
                ]}
              />

              <blockquote className="rounded-md border bg-muted px-3.5 py-3 text-13 leading-relaxed whitespace-pre-wrap">
                {testimonial.content}
              </blockquote>
            </DialogBody>

            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">{tc("actions.close")}</Button>
              </DialogClose>
              <Button variant="outline" onClick={() => onEdit(testimonial)}>
                <Pencil aria-hidden="true" />
                {t("actions.edit")}
              </Button>
              {testimonial.status === "PENDING" && (
                <Button isLoading={isApproving} onClick={() => onApprove(testimonial)}>
                  <CircleCheck aria-hidden="true" />
                  {t("actions.approve")}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
