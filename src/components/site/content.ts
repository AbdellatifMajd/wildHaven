import type { ProfileKey } from "@/modules/settings/settings.schema";

/**
 * Structure of the public site's fixed content (moved from the static site's build.py):
 * photos, sections and their order. The words are in ./i18n (en.ts, fr.ts, es.ts);
 * trips and contact details come from the database (see ./data.ts).
 * Owner's rule: do not invent trips, prices or facts.
 */

export const BRAND = "Wild Haven";

/** The other sites where the business has an official page (addresses: the dashboard's settings). */
export const PROFILE_NAMES: Record<ProfileKey, string> = {
  google: "Google",
  tripadvisor: "Tripadvisor",
  instagram: "Instagram",
  facebook: "Facebook",
  youtube: "YouTube",
};

/** Photos of the old site used by the fixed pages (alt texts: `alts` in the dictionaries). */
export const PHOTO_FILES = [
  "discover-villages-of-toubkal.jpg",
  "ouirgane-trekking.jpg",
  "ouirgane-hiking.jpg",
  "hiking-ascent-mount-toubkal-01.jpg",
  "hiking-ascent-mount-toubkal-04.jpg",
  "hiking-ascent-mount-toubkal-05.jpg",
  "hiking-in-amizmiz-valley.jpg",
  "berber-experience-cooking-class.jpg",
] as const;

export type PhotoName = (typeof PHOTO_FILES)[number];
export type SitePhoto = { name: PhotoName; src: string; position?: string };

const photo = (name: PhotoName, position?: string): SitePhoto => ({ name, src: `/images/photos/${name}`, position });

/** Photos taken off the whole site at the owner's request: never shown again, even where the database still names them. */
export const RETIRED_PHOTOS = ["/images/photos/hiking-ascent-mount-toubkal-02.jpg", "/images/photos/hiking-ascent-mount-toubkal-03.jpg"];
/** A stored photo, or null when it is one of them. */
export const shownPhoto = (src: string | null) => (src && !RETIRED_PHOTOS.includes(src) ? src : null);

/** Pages of the header and the footer (labels: `nav` in the dictionaries). `needs`: hidden while there is nothing on them. */
export const NAV = [
  { key: "treks", href: "/treks" },
  { key: "excursions", href: "/excursions", needs: "excursions" },
  { key: "destinations", href: "/destinations", needs: "destinations" },
  { key: "guides", href: "/travel-guides", needs: "guides" },
  { key: "about", href: "/about", needs: "about" },
] as const;

/** First photo of the home page, and of the links shared without a photo of their own. */
export const HOME_PHOTO = photo("discover-villages-of-toubkal.jpg", "10% 50%");
export const ABOUT_PHOTO = photo("hiking-ascent-mount-toubkal-04.jpg", "50% 60%");

/** Photo of a page shared on social networks or in a message. */
export const PAGE_PHOTOS = {
  treks: photo("ouirgane-trekking.jpg"),
  excursions: photo("ouirgane-hiking.jpg"),
  book: photo("hiking-ascent-mount-toubkal-05.jpg"),
} as const;

/** Trek length groups of the treks page (texts: `trekGroups` in the dictionaries). */
export const TREK_GROUPS = [
  { key: "short", match: (d: number) => d <= 3 },
  { key: "mid", match: (d: number) => d >= 4 && d <= 6 },
  // Was "7 to 8 days": open-ended now that trips can be added from the dashboard.
  { key: "long", match: (d: number) => d >= 7 },
] as const;

/**
 * What every trek includes. Every line is taken from the trips' own "included" texts and
 * itineraries (see the data migration): keep them true.
 */
export const INCLUDED = ["guide", "transfers", "nights", "meals"] as const;
