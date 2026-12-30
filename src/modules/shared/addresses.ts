import { prisma } from "@/lib/prisma";
import { settingsService } from "@/modules/settings";
import { formerTarget, type PageKind } from "./former-slugs";

/**
 * Addresses of the public pages written in the dashboard: /treks/<slug>, /excursions/<slug>,
 * /destinations/<slug>, /travel-guides/<slug>. Read by src/proxy.ts before a page is made.
 */

export const SECTIONS = { treks: "experience", excursions: "experience", destinations: "destination", "travel-guides": "guide" } as const;
export type Section = keyof typeof SECTIONS;

type Page = { id: string; path: string };

/** Published page of a kind, by its address or by its id. */
const FIND: Record<PageKind, (where: { slug: string } | { id: string }) => Promise<Page | null>> = {
  async experience(where) {
    const page = await prisma.experience.findFirst({ where: { ...where, published: true }, select: { id: true, slug: true, type: true } });
    return page && { id: page.id, path: `/${page.type === "EXCURSION" ? "excursions" : "treks"}/${page.slug}` };
  },
  async destination(where) {
    const page = await prisma.destination.findFirst({ where: { ...where, published: true }, select: { id: true, slug: true } });
    return page && { id: page.id, path: `/destinations/${page.slug}` };
  },
  async guide(where) {
    const page = await prisma.blog.findFirst({ where: { ...where, status: "PUBLISHED" }, select: { id: true, slug: true } });
    return page && { id: page.id, path: `/travel-guides/${page.slug}` };
  },
};

/** Addresses are in lowercase, without accents. MySQL compares without case or accents: it cannot tell. */
const SLUG = /^[a-z0-9-]+$/;

/** Id of the published page that has this address today. */
export async function pageId(kind: PageKind, slug: string): Promise<string | null> {
  return SLUG.test(slug) ? ((await FIND[kind]({ slug }))?.id ?? null) : null;
}

/**
 * Path of the published page that has this address, or had it before it was renamed or changed
 * from a trek into an excursion; null when there is none.
 */
export async function currentPath(section: Section, slug: string): Promise<string | null> {
  if (!SLUG.test(slug)) return null;
  const kind = SECTIONS[section];
  const page = await FIND[kind]({ slug });
  if (page) return page.path;
  const formerId = await formerTarget(kind, slug);
  return formerId && ((await FIND[kind]({ id: formerId }))?.path ?? null);
}

/** Whether a list page has something to show: an empty one is not a page. */
export const HAS_CONTENT = {
  "/excursions": async () => (await prisma.experience.count({ where: { type: "EXCURSION", published: true } })) > 0,
  "/destinations": async () => (await prisma.destination.count({ where: { published: true } })) > 0,
  "/travel-guides": async () => (await prisma.blog.count({ where: { status: "PUBLISHED" } })) > 0,
  "/about": async () =>
    (await prisma.teamMember.count({ where: { published: true, hasConsent: true } })) > 0 ||
    Object.values((await settingsService.get()).about).some(Boolean),
  "/reviews": async () => (await prisma.testimonial.count({ where: { status: "APPROVED" } })) > 0,
} as const;
export type ListPath = keyof typeof HAS_CONTENT;
export const isListPath = (path: string): path is ListPath => path in HAS_CONTENT;
