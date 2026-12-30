import { isWritten } from "@/modules/shared/text-fields";
import { GUIDE_PAGE_TEXTS, type GuideTexts } from "./guide.texts";

/** What a travel guide cannot be published without. Shared with the dashboard. */
export type GuideNeed = (typeof GUIDE_PAGE_TEXTS)[number];

/** What is still missing: the texts that make the page, in English, the reference of the site. */
export const guideNeeds = (english: GuideTexts): GuideNeed[] => GUIDE_PAGE_TEXTS.filter((field) => !isWritten(english[field]));
