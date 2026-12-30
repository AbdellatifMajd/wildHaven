"use client";

import { useMemo } from "react";
import { GUIDE_PAGE_TEXTS, GUIDE_TEXTS } from "@/modules/blogs/guide.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { GuideRow } from "../site/guide";
import type { MemberRow } from "../site/team";
import { useLinkedTrips, type DestinationRef } from "./linked";
import type { PreviewPage } from "./message";
import { PreviewPanel } from "./preview-panel";
import { progressIn } from "./progress";

export type GuidePreviewProps = {
  row: GuideRow;
  /** Members of the team named on the page, when they are public. */
  writer: MemberRow | null;
  reviewer: MemberRow | null;
  locale: ContentLocale;
  /** Every destination: the page names the one of the guide once it is published. */
  destinations?: readonly DestinationRef[];
};

/** The public page of the travel guide being written, before anything is saved. `row`: what would be stored, a new photo as a blob: URL. */
export function GuidePreview({ row, writer, reviewer, locale, destinations }: GuidePreviewProps) {
  const trips = useLinkedTrips(row.experiences);
  const place = destinations?.find(({ id, published }) => published && id === row.destinationId);
  const page = useMemo<PreviewPage>(() => ({ kind: "guide", row, place, trips, writer, reviewer }), [row, place, trips, writer, reviewer]);
  return <PreviewPanel page={page} locale={locale} progress={(shown) => progressIn(row, GUIDE_TEXTS, GUIDE_PAGE_TEXTS, shown)} />;
}
