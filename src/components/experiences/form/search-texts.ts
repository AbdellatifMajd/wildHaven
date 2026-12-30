import { searchText } from "@/components/site/localize";
import { tripDescription, tripTitle } from "@/components/site/seo-text";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { baseTitle, typeOf, type ExperienceForm } from "./model";

/** The title and the text that Google gets when nobody wrote them, made as the site makes them (`tripMetadata`). */
export function automaticSearchTexts(form: ExperienceForm, locale: ContentLocale, destination?: string) {
  const { [locale]: own, en } = form.texts;
  const shown = (field: "title" | "description" | "startPoint") => own[field].trim() || en[field].trim();
  const trip = {
    title: shown("title") || baseTitle(form.texts),
    kind: typeOf(form) === "EXCURSION" ? "excursion" : "trek",
    days: form.days,
    summary: shown("description"),
    startPoint: shown("startPoint"),
    metaTitle: searchText("", own.title.trim() !== "", en.metaTitle.trim()),
    metaDescription: searchText("", own.description.trim() !== "", en.metaDescription.trim()),
  } as const;
  return { title: tripTitle(trip, locale, destination), description: tripDescription(trip, locale) };
}
