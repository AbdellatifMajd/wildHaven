import { guideSummary, localizeGuide, toGuideSource } from "@/components/site/guide";
import { guideTitle, pageDescription } from "@/components/site/seo-text";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { toGuideRow, type GuideForm } from "./guide-model";

/** The title and the text that Google gets when nobody wrote them, made as the site makes them (`guideMetadata`). */
export function automaticSearchTexts(form: GuideForm, locale: ContentLocale) {
  const texts = { ...form.texts, [locale]: { ...form.texts[locale], metaTitle: "", metaDescription: "" } };
  const guide = localizeGuide(toGuideSource(toGuideRow({ ...form, texts })), locale);
  return { title: guideTitle(guide), description: pageDescription(guide.metaDescription, guideSummary(guide)) };
}
