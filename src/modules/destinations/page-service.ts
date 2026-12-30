import { cleanHtml } from "@/lib/clean-html";
import { invalidField } from "@/lib/errors";
import {
  freeSlug,
  nextSlug,
  type forgetSlugs,
  type formerTarget,
  type PageKind,
  type rememberSlug,
} from "@/modules/shared/former-slugs";

/** What the services of the destinations and of the travel guides do in the same way. Server only. */

/** Where the former addresses are kept (src/modules/shared/former-slugs.ts). */
export type FormerSlugs = {
  formerTarget: typeof formerTarget;
  rememberSlug: typeof rememberSlug;
  forgetSlugs: typeof forgetSlugs;
};

type Page = { id: string; slug: string; name: string; publishedAt: Date | null };

/**
 * Addresses of the pages of a kind. One follows the name of its page until the first publication;
 * then it only changes when somebody asks for it, and the former one still leads to the page.
 */
export class PageAddresses {
  constructor(
    private readonly kind: PageKind,
    private readonly findBySlug: (slug: string) => Promise<{ id: string } | null>,
    private readonly former: FormerSlugs,
  ) {}

  /** Whether an address leads, or once led, to another page than `id`. */
  private async isTaken(slug: string, id?: string) {
    const [page, formerId] = await Promise.all([this.findBySlug(slug), this.former.formerTarget(this.kind, slug)]);
    return (!!page && page.id !== id) || (!!formerId && formerId !== id);
  }

  private async chosen(slug: string, id?: string) {
    if (await this.isTaken(slug, id)) {
      throw invalidField("slug", "Cette adresse mène déjà à une autre page du site. Choisissez-en une autre.");
    }
    return slug;
  }

  private free(name: string, id?: string) {
    return freeSlug(name, this.kind, (slug) => this.isTaken(slug, id));
  }

  /** Address of a new page: the one somebody chose, or one made from its name. */
  first(name: string, slug?: string) {
    return slug ? this.chosen(slug) : this.free(name);
  }

  /** Address after a change of the page, or undefined when it stays. */
  next(page: Page, change: { slug?: string; name?: string }) {
    if (change.slug && change.slug !== page.slug) return this.chosen(change.slug, page.id);
    return nextSlug(page, change, (name) => this.free(name, page.id));
  }

  /** Once the page has its new address: the links to the one that visitors know still work. */
  async keep({ id, slug, publishedAt }: Page, current: string) {
    if (publishedAt && slug !== current) await this.former.rememberSlug(this.kind, slug, id, current);
  }

  /** Once the page is deleted: its addresses are free again. */
  forget(id: string) {
    return this.former.forgetSlugs(this.kind, id);
  }
}

type Formatted<F extends string> = { [K in F]?: string };
type Content<F extends string> = Formatted<F> & { translations?: { fr?: Formatted<F>; es?: Formatted<F> } };

/** The same content with the HTML of `field` cleaned, in every language. */
export function withCleanHtml<F extends string, T extends Content<F>>(content: T, field: F): T {
  const clean = <V extends Formatted<F>>(texts: V): V => (texts[field] ? { ...texts, [field]: cleanHtml(texts[field]) } : texts);
  const { fr, es } = content.translations ?? {};
  const translations = { ...content.translations, ...(fr && { fr: clean(fr) }), ...(es && { es: clean(es) }) };
  return clean(content.translations ? { ...content, translations } : content);
}

/**
 * Refuses to put a page online without what it needs. One that already is online without it
 * (`known`) can still be edited.
 */
export function checkNeeds<N extends string>(needs: readonly N[], known: readonly N[], messages: Readonly<Record<N, string>>) {
  const missing = needs.find((need) => !known.includes(need));
  if (missing) throw invalidField(missing, messages[missing]);
}
