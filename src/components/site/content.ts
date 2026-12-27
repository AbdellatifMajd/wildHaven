/**
 * Structure of the public site's fixed content (moved from the static site's build.py):
 * photos, sections and their order. The words are in ./i18n (en.ts, fr.ts, es.ts);
 * trips and contact details come from the database (see ./data.ts).
 * Owner's rule: do not invent trips, prices or facts.
 */

export const BRAND = "Wild Haven";

/** Photos of the old site used by the fixed pages (alt texts: `alts` in the dictionaries). */
export const PHOTO_FILES = [
  "discover-villages-of-toubkal.jpg",
  "ouirgane-trekking.jpg",
  "ouirgane-hiking.jpg",
  "hiking-ascent-mount-toubkal-01.jpg",
  "hiking-ascent-mount-toubkal-04.jpg",
  "hiking-ascent-mount-toubkal-05.jpg",
  "hiking-ascent-to-mount-of-toubkal.jpg",
  "hiking-in-amizmiz-valley.jpg",
  "trek-morocco-high-atlas.jpg",
  "mount-toubkal-trek.jpg",
  "berber-experience-cooking-class.jpg",
  "atlas-landscape-with-mule-ride-in-mountain.jpg",
] as const;

export type PhotoName = (typeof PHOTO_FILES)[number];
export type SitePhoto = { name: PhotoName; src: string; position?: string };

const photo = (name: PhotoName, position?: string): SitePhoto => ({ name, src: `/images/photos/${name}`, position });

/** Group photo taken off the whole site at the owner's request: its file is gone, never show it again. */
export const RETIRED_PHOTO = "/images/photos/hiking-ascent-mount-toubkal-02.jpg";

export const NAV = [
  { key: "activities", href: "/#activities" },
  { key: "treks", href: "/treks" },
] as const;

export const HOME_SLIDES = [
  photo("discover-villages-of-toubkal.jpg", "35% 50%"),
  photo("ouirgane-trekking.jpg", "35% 60%"),
  photo("hiking-ascent-mount-toubkal-04.jpg", "50% 50%"),
  photo("hiking-ascent-mount-toubkal-05.jpg"),
] as const;

/** Photo strip under the home "about" block (the middle one is shown larger). */
export const HOME_STRIP = [
  photo("hiking-ascent-mount-toubkal-05.jpg"),
  photo("ouirgane-hiking.jpg"),
  photo("hiking-in-amizmiz-valley.jpg"),
  photo("trek-morocco-high-atlas.jpg"),
] as const;

export const PAGE_HEROES = {
  excursions: photo("atlas-landscape-with-mule-ride-in-mountain.jpg", "55% 60%"),
  treks: photo("ouirgane-trekking.jpg", "45% 60%"),
  book: photo("mount-toubkal-trek.jpg", "40% 50%"),
} as const;

/** Trek length groups of the "Treks and tours" page (texts: `trekGroups` in the dictionaries). */
export const TREK_GROUPS = [
  { key: "short", match: (d: number) => d <= 3 },
  { key: "mid", match: (d: number) => d >= 4 && d <= 6 },
  // Was "7 to 8 days": open-ended now that trips can be added from the dashboard.
  { key: "long", match: (d: number) => d >= 7 },
] as const;

/**
 * "What is included" rows of the home page. Every line is taken from the trips'
 * own "included" texts and itineraries (see the data migration): keep them true.
 */
export const INCLUDED = [
  { key: "guide", photo: photo("hiking-ascent-to-mount-of-toubkal.jpg", "35% 40%") },
  { key: "transfers", photo: photo("discover-villages-of-toubkal.jpg") },
  { key: "nights", photo: photo("hiking-ascent-mount-toubkal-01.jpg") },
  // Photo chosen in the dashboard's settings (berber-experience-cooking-class.jpg by default).
  { key: "meals", photo: null },
] as const;

/** "Before you come" columns, in order. */
export const CONDITIONS = ["payment", "bring", "food", "pickup"] as const;
