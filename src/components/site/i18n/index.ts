import type { SitePhoto } from "../content";
import type { Locale } from "./config";
import { en, type Dictionary } from "./en";
import { es } from "./es";
import { fr } from "./fr";

export * from "./config";
export type { Dictionary } from "./en";

/** Texts of the public site, by language. A client component of the site receives the words it shows as props. */
const DICTIONARIES: Record<Locale, Dictionary> = { en, fr, es };

export const getDictionary = (locale: Locale) => DICTIONARIES[locale];

/** A fixed photo of the site with its alt text in the given language. */
export const photoOf = (dict: Dictionary, photo: SitePhoto) => ({
  src: photo.src,
  alt: dict.alts[photo.name],
  position: photo.position,
});
