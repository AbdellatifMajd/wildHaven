"use client";

import { useState } from "react";
import { PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-dialog";
import { CreateButton } from "@/components/shared/create-button";
import { PageHeader } from "@/components/shared/page-header";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFilterInAddress, useOpenedInAddress } from "@/hooks/use-address";
import { useDialogTarget } from "@/hooks/use-dialog-target";
import { reviewState } from "@/modules/testimonials/testimonial.rules";
import { useGetTestimonialsQuery } from "@/store/api/testimonials-api";
import type { ReviewInviteDTO } from "@/types/entities";
import { LinkDialog } from "./link-dialog";
import { LinksTab } from "./links-tab";
import { RefusalDialog } from "./refusal-dialog";
import { ReviewDetailsDialog } from "./review-details-dialog";
import { ReviewsTab } from "./reviews-tab";
import { TeamReviewDialog } from "./team-review-dialog";
import { useReviewActions } from "./use-review-actions";

/** In the address, for a link that is not made from a booking (?invite=new). */
const NEW = "new";
const PANEL = "flex flex-col gap-4";

/**
 * Reviews of the travellers: asked for with a personal link, read here, then published or refused.
 * `?review=<id>` opens a review, `?invite=<booking id>` asks the traveller of a booking.
 */
export function TestimonialsView() {
  const { t } = useTranslation("testimonials");
  const { data: reviews } = useGetTestimonialsQuery();
  const [tab, setTab] = useFilterInAddress("tab");
  const opened = useOpenedInAddress("review");
  const asked = useOpenedInAddress("invite");
  const [isAdding, setIsAdding] = useState(false);
  const sending = useDialogTarget<ReviewInviteDTO>();
  const { change, refusal, deletion, decisions, rowActions } = useReviewActions({ onPublished: opened.close });

  // Kept while its window closes.
  const review = reviews?.find(({ id }) => id === opened.id);
  const [shown, setShown] = useState(review);
  if (review && review !== shown) setShown(review);

  const doomed = deletion.target;

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <>
            <Button variant="outline" className="max-sm:w-11 max-sm:px-0" onClick={() => setIsAdding(true)}>
              <PenLine aria-hidden="true" />
              <span className="max-sm:sr-only">{t("team.title")}</span>
            </Button>
            <CreateButton label={t("ask.title")} onClick={() => asked.open(NEW)} />
          </>
        }
      />

      <Tabs value={tab === "links" ? tab : "reviews"} onValueChange={(next) => setTab(next === "links" ? next : null)} className="gap-4">
        <TabsList aria-label={t("tabs.label")}>
          <TabsTrigger value="reviews" className="touch:min-w-11">
            {t("tabs.reviews")}
          </TabsTrigger>
          <TabsTrigger value="links">{t("tabs.links")}</TabsTrigger>
        </TabsList>
        <TabsContent value="reviews" className={PANEL}>
          <ReviewsTab
            onOpen={opened.open}
            actionsFor={(item) => rowActions(item, opened.open)}
            onAsk={() => asked.open(NEW)}
          />
        </TabsContent>
        <TabsContent value="links" className={PANEL}>
          <LinksTab onSend={sending.show} onSeeReview={opened.open} />
        </TabsContent>
      </Tabs>

      {shown && (
        <ReviewDetailsDialog
          key={shown.id}
          review={shown}
          open={!!review}
          onClose={opened.close}
          actions={decisions(shown)}
          onChange={change}
        />
      )}
      <RefusalDialog
        review={refusal.target}
        open={refusal.open}
        onClose={refusal.close}
        onDecide={change}
        isLoading={refusal.isLoading}
      />
      <ConfirmDeleteDialog
        open={deletion.open}
        onOpenChange={deletion.onOpenChange}
        title={t("delete.title", { name: doomed?.authorName ?? "" })}
        description={
          doomed && (
            <>
              {t("delete.description")} {doomed.invite && t("delete.link")}{" "}
              {reviewState(doomed) === "PENDING" && t("delete.keep")}
            </>
          )
        }
        onConfirm={() => void deletion.confirm()}
        isLoading={deletion.isLoading}
      />
      <TeamReviewDialog open={isAdding} onClose={() => setIsAdding(false)} />
      <LinkDialog open={!!asked.id} onClose={asked.close} bookingId={asked.id} />
      <LinkDialog open={sending.open} onClose={sending.close} link={sending.target} />
    </>
  );
}
