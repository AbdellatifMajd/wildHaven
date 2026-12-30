import { isWritten } from "@/modules/shared/text-fields";
import { DESTINATION_PAGE_TEXTS, type DestinationTexts } from "./destination.texts";

/** What a destination cannot be published without. Shared with the dashboard. */
export const DESTINATION_NEEDS = [...DESTINATION_PAGE_TEXTS, "images"] as const;
export type DestinationNeed = (typeof DESTINATION_NEEDS)[number];

/** What is still missing: the texts that make the page, in English, the reference of the site, and one photo. */
export const destinationNeeds = (english: DestinationTexts, images: readonly unknown[]) =>
  DESTINATION_NEEDS.filter((need) => (need === "images" ? images.length === 0 : !isWritten(english[need])));
