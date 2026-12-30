"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RadioOptions } from "@/components/shared/radio-options";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogForm,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { REFUSAL_REASONS, reviewState } from "@/modules/testimonials/testimonial.rules";
import type { UpdateTestimonialInput } from "@/modules/testimonials/testimonial.schema";
import type { TestimonialDTO } from "@/types/entities";
import { toImageList } from "@/utils/images";

const REASONS = [...REFUSAL_REASONS, "WITHDRAWN"] as const;
type Reason = (typeof REASONS)[number];
const REASON_ID = "refusal-reason";

type RefusalDialogProps = {
  review: TestimonialDTO | null;
  open: boolean;
  onClose: () => void;
  onDecide: (review: TestimonialDTO, change: UpdateTestimonialInput) => Promise<boolean>;
  isLoading: boolean;
};

/** Asks why a review is refused or taken off the site: a bad rating is not among the answers. */
export function RefusalDialog({ review, open, onClose, ...props }: RefusalDialogProps) {
  const { t: tc } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md" closeLabel={tc("actions.close")}>
        {review && <RefusalForm review={review} onClose={onClose} {...props} />}
      </DialogContent>
    </Dialog>
  );
}

type RefusalFormProps = Omit<RefusalDialogProps, "review" | "open"> & { review: TestimonialDTO };

function RefusalForm({ review, onClose, onDecide, isLoading }: RefusalFormProps) {
  const { t } = useTranslation("testimonials");
  const { t: tc } = useTranslation();
  const [reason, setReason] = useState<Reason | null>(null);
  const [isMissing, setIsMissing] = useState(false);
  const isPublished = reviewState(review) === "APPROVED";
  const { length: photos } = toImageList(review.photos);
  const name = review.authorName;

  /** What follows from the reason chosen. */
  const effects = [
    reason === "WITHDRAWN" && t("refusal.final"),
    reason && reason !== "WITHDRAWN" && review.invite && t("refusal.told"),
    photos > 0 && t("refusal.photos", { count: photos }),
  ].filter(Boolean);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!reason) {
      setIsMissing(true);
      document.querySelector<HTMLElement>(`#${REASON_ID} input`)?.focus();
      return;
    }
    const isDone = await onDecide(review, reason === "WITHDRAWN" ? { decision: "withdraw" } : { decision: "refuse", reason });
    if (!isDone) return;
    toast.success(t(isPublished || reason === "WITHDRAWN" ? "toasts.takenDown" : "toasts.refused"));
    onClose();
  };

  return (
    <DialogForm noValidate onSubmit={(event) => void submit(event)}>
      <DialogHeader>
        <DialogTitle>{t(isPublished ? "refusal.takeDownTitle" : "refusal.title", { name })}</DialogTitle>
        <DialogDescription>{t("fairness")}</DialogDescription>
      </DialogHeader>
      <DialogBody className="grid content-start gap-3">
        <RadioOptions
          id={REASON_ID}
          label={t("refusal.question")}
          options={REASONS.map((value) => ({ value, label: t(`refusal.reasons.${value}`) }))}
          value={reason}
          onChange={(value) => {
            setReason(value);
            setIsMissing(false);
          }}
          error={isMissing ? t("refusal.choose") : undefined}
        />
        <p role="status" className="text-13 text-foreground-secondary">
          {effects.join(" ")}
        </p>
      </DialogBody>
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">{tc("actions.cancel")}</Button>
        </DialogClose>
        <Button type="submit" variant="destructive" isLoading={isLoading}>
          {t(isPublished ? "actions.takeDown" : "actions.refuse")}
        </Button>
      </DialogFooter>
    </DialogForm>
  );
}
