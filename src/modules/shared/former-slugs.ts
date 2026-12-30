import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/slugify";

/**
 * Former addresses of published pages: src/proxy.ts sends them to the current one with a
 * permanent redirect, so that no known link is ever lost.
 */

export type PageKind = "experience" | "destination" | "guide";

/** Keeps `slug` as an address of the page `targetId`, now served as `current`. */
export async function rememberSlug(kind: PageKind, slug: string, targetId: string, current: string) {
  // The page may go back to an address it had before: that one is no longer a former address.
  await prisma.formerSlug.deleteMany({ where: { kind, slug: current } });
  await prisma.formerSlug.upsert({
    where: { kind_slug: { kind, slug } },
    create: { kind, slug, targetId },
    update: { targetId },
  });
}

/** After a page is deleted, another one may have its former addresses. */
export async function forgetSlugs(kind: PageKind, targetId: string) {
  await prisma.formerSlug.deleteMany({ where: { kind, targetId } });
}

/** Id of the page that had this address, or null. */
export async function formerTarget(kind: PageKind, slug: string) {
  const former = await prisma.formerSlug.findUnique({ where: { kind_slug: { kind, slug } } });
  return former?.targetId ?? null;
}

/**
 * Address of a page after a change of its name. It follows the name as long as nobody chose
 * it and the page was never published; then it stays, whatever the name becomes.
 */
export async function nextSlug(
  current: { slug: string; name: string; publishedAt: Date | null },
  input: { slug?: string; name?: string },
  toSlug: (name: string) => Promise<string>,
) {
  if (input.slug !== undefined) return input.slug;
  if (current.publishedAt || input.name === undefined || input.name === current.name) return undefined;
  const automatic = slugify(current.name);
  const isAutomatic = current.slug === automatic || new RegExp(`^${automatic}-\\d+$`).test(current.slug);
  return isAutomatic ? toSlug(input.name) : undefined;
}

/** First free address made from a name: "ouirgane-trekking", then "ouirgane-trekking-2"… */
export async function freeSlug(name: string, fallback: string, isTaken: (slug: string) => Promise<boolean>) {
  const base = slugify(name) || fallback;
  for (let number = 1; ; number++) {
    const slug = number === 1 ? base : `${base}-${number}`;
    if (!(await isTaken(slug))) return slug;
  }
}
