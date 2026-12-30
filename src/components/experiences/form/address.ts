import { tripPath } from "@/components/site/format";
import type { Locale } from "@/components/site/i18n";
import { slugify } from "@/lib/slugify";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";
import { baseTitle, typeOf, type ExperienceForm } from "./model";

/** Addresses of the page of an experience: the present one, and the one that saving would give it. */

const pathOf = (type: ExperienceType, slug: string, locale: Locale) =>
  tripPath({ kind: type === "EXCURSION" ? "excursion" : "trek", slug }, locale);

export const savedPath = ({ type, slug }: ExperienceDTO, locale: Locale = "en") => pathOf(type, slug, locale);

/** Whether a visitor may know the address: it never changes by itself any more. */
export const wasOnline = (saved: ExperienceDTO | undefined) => !!saved && (saved.published || saved.publishedAt !== null);

/** "lac-ifni", or "lac-ifni-2" when the first one was taken. */
function isMadeFrom(slug: string, name: string) {
  const base = slugify(name);
  return slug === base || (slug.startsWith(`${base}-`) && /^\d+$/.test(slug.slice(base.length + 1)));
}

/**
 * Address after a save. As in the service, the one of a page that was never online follows its
 * name, unless somebody typed it.
 */
export function nextPath(form: ExperienceForm, saved: ExperienceDTO | undefined, locale: Locale = "en") {
  const typed = slugify(form.slug);
  const name = baseTitle(form.texts);
  const followsName =
    !!saved && !wasOnline(saved) && typed === saved.slug && name !== saved.title && isMadeFrom(saved.slug, saved.title);
  const slug = (followsName ? "" : typed || saved?.slug) || slugify(name);
  return pathOf(typeOf(form), slug || "…", locale);
}

/** The address that visitors know and the one that replaces it; null when it stays the same. */
export function addressChange(form: ExperienceForm, saved: ExperienceDTO | undefined) {
  if (!saved || !wasOnline(saved)) return null;
  const [from, to] = [savedPath(saved), nextPath(form, saved)];
  return from === to ? null : { from, to };
}
