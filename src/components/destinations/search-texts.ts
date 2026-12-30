import { localizePlace, toPlaceSource } from "@/components/site/place";
import { pageDescription, placeTitle } from "@/components/site/seo-text";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";
import { stripHtml } from "@/utils/text";
import { toPlaceRow, type DestinationForm } from "./destination-model";

/** The title and the text that Google gets when nobody wrote them, made as the site makes them (`placeMetadata`). */
export function automaticSearchTexts(form: DestinationForm, locale: ContentLocale, experiences: readonly ExperienceDTO[]) {
  const texts = { ...form.texts, [locale]: { ...form.texts[locale], metaTitle: "", metaDescription: "" } };
  const place = localizePlace(toPlaceSource(toPlaceRow({ ...form, texts })), locale);
  const isOffered = (type: ExperienceType) => experiences.some((experience) => experience.published && experience.type === type);
  return {
    title: placeTitle(place, { treks: isOffered("TOUR"), excursions: isOffered("EXCURSION") }, locale),
    description: pageDescription(place.metaDescription, stripHtml(place.description)),
  };
}
