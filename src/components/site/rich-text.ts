import { slugify } from "@/lib/slugify";
import { decodeEntities } from "@/utils/entities";
import { localePath, splitLocale, type Locale } from "./i18n/config";

/**
 * Reads the HTML of the dashboard's editor into a small tree. The pages draw their own elements
 * from it and never insert the HTML itself: a text can only add what is listed here, even in the
 * dashboard's preview, where it was not cleaned yet. No server-only import.
 */

const TAGS = [
  "p", "h2", "h3", "ul", "ol", "li", "strong", "em", "u", "a", "blockquote", "br",
  "table", "thead", "tbody", "tr", "th", "td",
] as const;
export type RichTag = (typeof TAGS)[number];

export type RichElement = {
  tag: RichTag;
  /** Of a section title (h2): its address in the page. */
  id?: string;
  /** Of a link. */
  href?: string;
  /** Of a title cell. */
  scope?: "col" | "row";
  children: RichNode[];
};
export type RichNode = string | RichElement;

const isTag = (name: string): name is RichTag => (TAGS as readonly string[]).includes(name);
const isA =
  (...tags: RichTag[]) =>
  (node: RichNode): node is RichElement =>
    typeof node !== "string" && tags.includes(node.tag);
const isTitleCell = isA("th");

/** Neither the text of a script nor the one of a style is a text of the page. */
const HIDDEN = /<(script|style|template)\b[\s\S]*?<\/\1\s*>/gi;
/** A comment, or a tag with its attributes (a quoted value may contain ">"). */
const TOKEN = /<!--[\s\S]*?-->|<(\/?)([a-z][a-z0-9]*)((?:[^"'>]|"[^"]*"|'[^']*')*)>/gi;
/** Only the pages of the site, the web, an email or a telephone: never "javascript:". */
const HREF = /\shref\s*=\s*(?:"([^"]*)"|'([^']*)')/i;
const SAFE_HREF = /^(?:https?:\/\/|mailto:|tel:|#|\/(?!\/))/i;

/** Between the rows of a table or the items of a list, spaces are not a text. */
const CONTAINERS: readonly RichTag[] = ["ul", "ol", "table", "thead", "tbody", "tr"];
const INLINE: readonly RichTag[] = ["strong", "em", "u", "a", "br"];

function linkTarget(attributes: string) {
  const [, double, single] = HREF.exec(attributes) ?? [];
  const href = decodeEntities(double ?? single ?? "").trim();
  return SAFE_HREF.test(href) ? href : undefined;
}

function parse(html: string): RichNode[] {
  const root: RichElement = { tag: "p", children: [] };
  let open = [root];
  const current = () => open[open.length - 1];
  const close = (tag: RichTag) => {
    const index = open.findLastIndex((element, depth) => depth > 0 && element.tag === tag);
    if (index > 0) open = open.slice(0, index);
  };
  const addText = (text: string) => {
    const isBetweenBlocks = current() === root || CONTAINERS.includes(current().tag);
    if (text && !(isBetweenBlocks && text.trim() === "")) current().children.push(decodeEntities(text));
  };

  const source = html.replace(HIDDEN, "");
  let end = 0;
  for (const match of source.matchAll(TOKEN)) {
    addText(source.slice(end, match.index));
    end = match.index + match[0].length;
    const tag = match[2]?.toLowerCase();
    if (!tag || !isTag(tag)) continue;
    if (match[1]) {
      close(tag);
      continue;
    }
    // A paragraph ends where the next block begins, as in a browser.
    if (!INLINE.includes(tag)) close("p");
    const element: RichElement = { tag, ...(tag === "a" && { href: linkTarget(match[3]) }), children: [] };
    current().children.push(element);
    if (tag !== "br") open.push(element);
  }
  addText(source.slice(end));
  return root.children;
}

/** The words of an element, without its formatting. */
const textOf = (node: RichNode): string => (typeof node === "string" ? node : node.children.map(textOf).join(""));

type Cells = RichElement[];
/** The cells of each row, wherever the rows are. */
const cellsOf = (nodes: readonly RichNode[]): Cells[] =>
  nodes.flatMap((node) => {
    if (typeof node === "string") return [];
    if (node.tag !== "tr") return cellsOf(node.children);
    const cells = node.children.filter(isA("th", "td"));
    return cells.length > 0 ? [cells] : [];
  });

/** The rows of titles at the top are the head of the table; under them, a title names its row. */
function toTable({ children }: RichElement): RichElement {
  const rows = cellsOf(children);
  const head = Math.max(0, rows.findIndex((cells) => !cells.every(isTitleCell)));
  const part = (tag: "thead" | "tbody", scope: "col" | "row", items: readonly Cells[]): RichElement[] => {
    const toRow = (cells: Cells): RichElement => ({ tag: "tr", children: cells.map((cell) => (isTitleCell(cell) ? { ...cell, scope } : cell)) });
    return items.length > 0 ? [{ tag, children: items.map(toRow) }] : [];
  };
  return { tag: "table", children: [...part("thead", "col", rows.slice(0, head)), ...part("tbody", "row", rows.slice(head))] };
}

/** Ids that the page already uses. */
const RESERVED = ["content", "trips"];

function idMaker() {
  const used = new Set(RESERVED);
  return (text: string) => {
    const base = slugify(text) || "section";
    let id = base;
    for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
    used.add(id);
    return id;
  };
}

/** Lines left empty in the editor would only leave holes in the page. */
const isEmpty = (node: RichNode) => isA("p", "h2", "h3")(node) && textOf(node).trim() === "";

/** The text of a page, ready to be drawn (./prose.tsx). */
export function readRichText(html: string): RichNode[] {
  const newId = idMaker();
  return parse(html)
    .filter((node) => !isEmpty(node))
    .map((node) => {
      if (isA("h2")(node)) return { ...node, id: newId(textOf(node)) };
      return isA("table")(node) ? toTable(node) : node;
    });
}

export type Heading = { id: string; text: string };

/** Titles of the sections, for the table of contents of a long text. */
export const headingsOf = (nodes: readonly RichNode[]): Heading[] =>
  nodes.flatMap((node) => (typeof node !== "string" && node.id ? [{ id: node.id, text: textOf(node).trim() }] : []));

const withoutWww = (host: string) => host.replace(/^www\./, "");

/**
 * Where a link of a text leads on our site, in the language of the page: "/fr/treks" or
 * "https://wildhaven.ma/treks" -> "/es/treks". Null for another site, an email or a file.
 */
export function toSitePath(href: string, siteUrl: string, locale: Locale) {
  if (href.startsWith("#") || !URL.canParse(href, siteUrl)) return null;
  const { hostname, pathname, search, hash } = new URL(href, siteUrl);
  if (withoutWww(hostname) !== withoutWww(new URL(siteUrl).hostname) || /\.\w{2,5}$/.test(pathname)) return null;
  return `${localePath(locale, splitLocale(pathname).path)}${search}${hash}`;
}
