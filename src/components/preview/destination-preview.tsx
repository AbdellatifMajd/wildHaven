"use client";

import { useMemo } from "react";
import { DESTINATION_PAGE_TEXTS, DESTINATION_TEXTS } from "@/modules/destinations/destination.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { PlaceRow } from "../site/place";
import { useLinkedGuides, useLinkedTrips } from "./linked";
import type { PreviewPage } from "./message";
import { PreviewPanel } from "./preview-panel";
import { progressIn } from "./progress";

/** The public page of the destination being filled in, before anything is saved. `row`: what would be stored, new photos as blob: URLs. */
export function DestinationPreview({ row, locale }: { row: PlaceRow; locale: ContentLocale }) {
  const trips = useLinkedTrips(row.experiences);
  const guides = useLinkedGuides(row.guides);
  const page = useMemo<PreviewPage>(() => ({ kind: "destination", row, trips, guides }), [row, trips, guides]);
  return <PreviewPanel page={page} locale={locale} progress={(shown) => progressIn(row, DESTINATION_TEXTS, DESTINATION_PAGE_TEXTS, shown)} />;
}
