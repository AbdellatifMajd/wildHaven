import type { ContentLocale } from "@/modules/shared/content.schema";
import type { ExperienceDTO } from "@/types/entities";
import type { ExperienceForm } from "./model";

/** For the tests of this folder: a trip as the API returns it, stored before the form existed. */
export const storedTrip = (changes: Partial<ExperienceDTO> = {}): ExperienceDTO => ({
  id: "trip",
  title: "Mount Toubkal Trek",
  slug: "mount-toubkal-trek",
  type: "TOUR",
  description: "Four days in the Toubkal massif. ",
  days: 2,
  level: 0,
  startPoint: "Imlil",
  endPoint: null,
  distanceKm: null,
  ascentM: null,
  itinerary: ["Drive to Imlil.", "Summit."],
  pricing: null,
  priceFrom: 0,
  childrenDiscount: false,
  formulas: null,
  included: "Transfers, a guide.",
  extras: null,
  notIncluded: null,
  details: null,
  highlights: null,
  guideTip: null,
  faq: null,
  images: ["/images/photos/mount-toubkal-trek.jpg", "/images/photos/ouirgane-hiking.jpg"],
  imageAlt: "Three walkers",
  imageAlts: null,
  imagePosition: "50% 50%",
  featured: false,
  sortOrder: 60,
  published: true,
  publishedAt: "2026-01-01T00:00:00.000Z",
  metaTitle: null,
  metaDescription: null,
  ogImage: "/images/photos/mount-toubkal-trek.jpg",
  translations: {
    fr: { title: "Trek du mont Toubkal", description: "Quatre jours.", itinerary: ["Route vers Imlil.", "Sommet."], imageAlt: "Trois marcheurs" },
    es: { title: "Trekking al Toubkal" },
  },
  googleMap: null,
  map: null,
  destinations: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...changes,
});

export const edit = (form: ExperienceForm, changes: Partial<ExperienceForm>): ExperienceForm => ({ ...form, ...changes });

export const withText = (form: ExperienceForm, locale: ContentLocale, texts: Partial<ExperienceForm["texts"]["en"]>) =>
  edit(form, { texts: { ...form.texts, [locale]: { ...form.texts[locale], ...texts } } });

type Stop = ExperienceForm["map"]["stops"][number];
/** The same form with these places, confirmed on the map unless the test says otherwise. */
export const withStops = (form: ExperienceForm, stops: readonly Partial<Stop>[]) =>
  edit(form, {
    map: {
      ...form.map,
      stops: stops.map(
        (stop, index) => ({ id: `stop-${index}`, role: "stop", day: 1, name: "Imlil", position: [-7.92 + index / 100, 31.13], verified: true, ...stop }) as Stop,
      ),
    },
  });
