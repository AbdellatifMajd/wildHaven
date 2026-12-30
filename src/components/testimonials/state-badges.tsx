"use client";

import { useTranslation } from "react-i18next";
import { StatusBadge } from "@/components/shared/status-badge";
import { reviewState } from "@/modules/testimonials/testimonial.rules";
import type { ReviewInviteDTO, TestimonialDTO } from "@/types/entities";
import { LINK_TONES, REVIEW_TONES } from "./list-config";

export function ReviewBadge({ review }: { review: TestimonialDTO }) {
  const { t } = useTranslation("testimonials");
  const state = reviewState(review);
  return <StatusBadge tone={REVIEW_TONES[state]}>{t(`status.${state}`)}</StatusBadge>;
}

export function LinkBadge({ link: { state } }: { link: ReviewInviteDTO }) {
  const { t } = useTranslation("testimonials");
  return <StatusBadge tone={LINK_TONES[state]}>{t(`links.state.${state}`)}</StatusBadge>;
}
