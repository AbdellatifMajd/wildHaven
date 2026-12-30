import { guidePath, placePath } from "@/components/site/format";
import { slugify } from "@/lib/slugify";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { nameIn, type PageForm, type PageModel, type SavedPage } from "./page-model";

/** Addresses of a page: the present one, and the one that saving would give it. */

const PATHS = { destination: placePath, guide: guidePath } as const;
type Kind = keyof typeof PATHS;

export const pathOf = (kind: Kind, slug: string, locale: ContentLocale = "en") => PATHS[kind]({ slug }, locale);

/** Whether a visitor may know the address: it never changes by itself any more. */
export const wasOnline = (saved: SavedPage | undefined) => !!saved?.publishedAt;

/** "lac-ifni", or "lac-ifni-2" when the first one was taken. */
function isMadeFrom(slug: string, name: string) {
  const base = slugify(name);
  return slug === base || (slug.startsWith(`${base}-`) && /^\d+$/.test(slug.slice(base.length + 1)));
}

/** As in the service, the address of a page that was never online follows its name, unless somebody typed it. */
export function nextPath<F extends PageForm, D extends SavedPage>(model: PageModel<F, D>, form: F, saved?: D, locale?: ContentLocale) {
  const name = nameIn(form.texts, model.pageTexts[0]);
  const typed = slugify(form.slug);
  const follows = !!saved && !wasOnline(saved) && typed === saved.slug && name !== model.nameOf(saved) && isMadeFrom(saved.slug, model.nameOf(saved));
  const slug = (follows ? "" : typed || saved?.slug) || slugify(name);
  return pathOf(model.kind, slug || "…", locale);
}

/** The address that visitors know and the one that replaces it; null when it stays the same. */
export function addressChange<F extends PageForm, D extends SavedPage>(model: PageModel<F, D>, form: F, saved?: D) {
  if (!saved || !wasOnline(saved)) return null;
  const [from, to] = [pathOf(model.kind, saved.slug), nextPath(model, form, saved)];
  return from === to ? null : { from, to };
}
