import type { SitePage } from "@/components/shared/rich-text/site-pages";
import { readRichText, toSitePath, type RichNode } from "@/components/site/rich-text";
import { normalizeSearch, stripHtml } from "@/utils/text";
import { SITE_URL } from "@/utils/site-url";

/** Checks of the links that a text has to the pages of the site. */

export type TextLink = { href: string; words: string };

/** Pages that are not a content of the dashboard: they always answer. */
const FIXED = ["/", "/treks", "/excursions", "/destinations", "/travel-guides", "/about", "/reviews", "/book", "/privacy"];

const wordsOf = (node: RichNode): string => (typeof node === "string" ? node : node.children.map(wordsOf).join(""));

const linksOf = (nodes: readonly RichNode[]): TextLink[] =>
  nodes.flatMap((node) => {
    if (typeof node === "string") return [];
    return node.tag === "a" && node.href ? [{ href: node.href, words: wordsOf(node).trim() }] : linksOf(node.children);
  });

/** Without an address in the settings (development), a link without a host is still one of ours. */
const SITE = SITE_URL || "http://localhost";

/** "https://wildhaven.ma/fr/treks/x?a=1#b" -> "/treks/x"; null outside the site. */
const pageOf = (href: string, site: string) => toSitePath(href, site, "en")?.split(/[?#]/)[0] ?? null;

/** Links to an address of the site that no page online has: deleted, renamed, or still a draft. */
export function brokenLinks(html: string, pages: readonly SitePage[], site = SITE): TextLink[] {
  const online = new Set([...FIXED, ...pages.map(({ path }) => path)]);
  return linksOf(readRichText(html)).filter(({ href }) => {
    const page = pageOf(href, site);
    return page !== null && !online.has(page);
  });
}

const toWords = (text: string) => ` ${normalizeSearch(text).replace(/[^a-z0-9]+/g, " ").trim()} `;

/** Contents of the site named in a text that never links to them. */
export function unlinkedPages(html: string, pages: readonly SitePage[], site = SITE): SitePage[] {
  const linked = new Set(linksOf(readRichText(html)).map(({ href }) => pageOf(href, site)));
  const text = toWords(stripHtml(html));
  return pages.filter(({ path, kind, title }) => kind !== "page" && title.trim() && !linked.has(path) && text.includes(toWords(title)));
}
