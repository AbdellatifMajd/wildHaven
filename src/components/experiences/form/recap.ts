import type { TFunction } from "i18next";
import { shortPlace } from "@/components/site/format";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { normalizeSearch } from "@/utils/text";
import { isMapShown } from "../map/map-model";
import { completeLocales } from "./checks";
import { listInWords } from "./list-in-words";
import type { ExperienceForm } from "./model";

/** Where it starts and where it ends: the places that the map shows, otherwise the two meeting points. */
function endPoints({ map, googleMap, texts }: ExperienceForm, locale: ContentLocale) {
  const isShown = isMapShown(map) && !googleMap.trim();
  const places = isShown ? map.stops.filter((stop) => stop.verified).map((stop) => stop.name) : [];
  if (places.length > 1) return [places[0], places[places.length - 1]].map(shortPlace);
  const written = (field: "startPoint" | "endPoint") =>
    [locale, ...CONTENT_LOCALES].map((language) => texts[language][field].trim()).find(Boolean) ?? "";
  return [written("startPoint"), written("endPoint")].map(shortPlace);
}

/** "d'Imlil", "de Marrakech". */
const startsWithVowel = (place: string) => /^[aeiou]/.test(normalizeSearch(place));

/**
 * What a visitor will find, in one line: "Trek de 4 jours · d'Imlil à Imlil · 5 photos · en
 * anglais et en français". A wrong type or length is seen before the page is public.
 */
export function recapOf(form: ExperienceForm, locale: ContentLocale, t: TFunction<"experiences">, language: string) {
  const { type, days, gallery } = form;
  const [start, end] = endPoints(form, locale);
  const kind = type === "TOUR" ? t("recap.trek", { count: days }) : t(type ? "recap.excursion" : "recap.noType");
  const route = end ? t(startsWithVowel(start) ? "recap.routeFromVowel" : "recap.route", { start, end }) : t("recap.start", { start });
  const languages = completeLocales(form).map((written) => t(`languages.in.${written}`));

  return [
    kind,
    start && route,
    t("recap.photos", { count: gallery.length }),
    listInWords(languages, language),
  ]
    .filter(Boolean)
    .join(" · ");
}
