import { imageSrc } from "@/types/images";
import { toCreation, type ExperienceForm } from "../experiences/form/model";
import type { TripRow } from "../site/trip";

const EMPTY: TripRow = {
  id: "preview",
  slug: "preview",
  type: "EXCURSION",
  title: "",
  description: "",
  days: 1,
  level: 0,
  startPoint: null,
  endPoint: null,
  distanceKm: null,
  ascentM: null,
  highlights: null,
  itinerary: [],
  formulas: [],
  included: null,
  extras: null,
  notIncluded: null,
  details: null,
  guideTip: null,
  faq: [],
  images: [],
  imageAlt: null,
  imageAlts: {},
  imagePosition: "50% 50%",
  featured: false,
  metaTitle: null,
  metaDescription: null,
  ogImage: null,
  translations: {},
  map: null,
  googleMap: null,
  publishedAt: null,
  updatedAt: new Date(0).toISOString(),
};

/** What the site would read if the form were saved now. A new photo keeps the address that it has in this browser. */
export function toTripRow(form: ExperienceForm): TripRow {
  const { gallery, alts, days, map } = form;
  return {
    ...EMPTY,
    ...toCreation(form),
    type: form.type ?? (days > 1 ? "TOUR" : "EXCURSION"),
    images: gallery.map(imageSrc),
    imageAlts: Object.fromEntries(gallery.map((item) => [imageSrc(item), alts[item.id] ?? {}])),
    ogImage: null,
    // The page does not show the photos of the stops: a new one would only make the map unreadable.
    map: map.stops.length > 0 ? { ...map, stops: map.stops.map((stop) => ({ ...stop, image: undefined })) } : null,
  };
}
