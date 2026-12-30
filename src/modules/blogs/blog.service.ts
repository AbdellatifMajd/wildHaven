import { notFound } from "@/lib/errors";
import type { deleteUploads } from "@/lib/storage";
import { checkNeeds, PageAddresses, withCleanHtml, type FormerSlugs } from "@/modules/destinations/page-service";
import { readTexts } from "@/modules/destinations/page-texts";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { changedTexts } from "@/modules/shared/text-fields";
import { checkVersion } from "@/modules/shared/version";
import type { Blog } from "@prisma/client";
import type { BlogRepository } from "./blog.repository";
import type { CreateBlogInput, UpdateBlogInput } from "./blog.schema";
import { guideNeeds, type GuideNeed } from "./guide.rules";
import { GUIDE_TEXTS, type GuideTextField } from "./guide.texts";

const NEED_MESSAGES: Record<GuideNeed, string> = {
  title: "Écrivez le titre en anglais avant de publier : c'est la langue de référence du site",
  content: "Écrivez le texte en anglais avant de publier : c'est la langue de référence du site",
};

const textsOf = (guide: object) => readTexts(GUIDE_TEXTS, "title", guide);
const needsOf = (guide: object) => guideNeeds(textsOf(guide).en);

/** What visitors read on the page. The description of the photo and the search texts do not make it newer. */
const READ: readonly GuideTextField[] = ["title", "summary", "content", "faq"];

/** Whether visitors find another text, in any language. */
function isRewritten(before: object, after: object) {
  const [former, next] = [textsOf(before), textsOf(after)];
  return CONTENT_LOCALES.some((locale) => changedTexts(GUIDE_TEXTS, former[locale], next[locale]).some((field) => READ.includes(field)));
}

/** A share image that only repeats the main photo, as the former dashboard stored it, follows it. */
const nextOgImage = ({ coverImage, ogImage }: Blog, next: string | null | undefined) =>
  next !== undefined && ogImage && ogImage === coverImage ? next : undefined;

/** The files of a guide, each once. */
const filesOf = ({ coverImage, ogImage }: Pick<Blog, "coverImage" | "ogImage">) => [
  ...new Set([coverImage, ogImage].filter((url) => url !== null)),
];

export class BlogService {
  private readonly addresses: PageAddresses;

  constructor(
    private readonly blogs: BlogRepository,
    former: FormerSlugs,
    private readonly deletePhotos: typeof deleteUploads,
  ) {
    this.addresses = new PageAddresses("guide", (slug) => blogs.findBySlug(slug), former);
  }

  /** Published guides with their links, for the public pages. */
  listPublishedGuides() {
    return this.blogs.findPublishedGuides();
  }

  listForPublicApi() {
    return this.blogs.findPublic();
  }

  async findForPublicApi(slug: string) {
    const blog = await this.blogs.findPublicBySlug(slug);
    if (!blog) throw notFound("Guide de voyage");
    return blog;
  }

  /** Every guide, drafts included. */
  list() {
    return this.blogs.findAll();
  }

  async findOrFail(id: string) {
    const blog = await this.blogs.findById(id);
    if (!blog) throw notFound("Guide de voyage");
    return blog;
  }

  /** `authorId`: the account that creates it, never shown on the site (`writerId` is). */
  async create(input: CreateBlogInput, authorId: string) {
    const { content = "", ...rest } = withCleanHtml(input, "content");
    const guide = { ...rest, content };
    const isPublic = input.status === "PUBLISHED";
    if (isPublic) checkNeeds(needsOf(guide), [], NEED_MESSAGES);
    const now = new Date();
    return this.blogs.create({
      ...guide,
      authorId,
      slug: await this.addresses.first(input.title, input.slug),
      publishedAt: isPublic ? now : null,
      contentUpdatedAt: now,
    });
  }

  /** `updatedAt`: the version that the form was opened on. */
  async update(id: string, { updatedAt, ...input }: UpdateBlogInput) {
    const current = await this.findOrFail(id);
    checkVersion(current, updatedAt);
    const wasPublic = current.status === "PUBLISHED";
    const changes = withCleanHtml(input, "content");
    const next = { ...current, ...changes };
    if (next.status === "PUBLISHED") checkNeeds(needsOf(next), wasPublic ? needsOf(current) : [], NEED_MESSAGES);
    const page = { ...current, name: current.title };
    const data = {
      ...changes,
      // The date of a check goes away with the name of who made it.
      ...(changes.reviewerId === null && { reviewedAt: null }),
      slug: await this.addresses.next(page, { slug: changes.slug, name: changes.title }),
      ogImage: nextOgImage(current, changes.coverImage),
      publishedAt: current.publishedAt ?? (changes.status === "PUBLISHED" ? new Date() : undefined),
      contentUpdatedAt: isRewritten(current, next) ? new Date() : undefined,
    };
    const updated = await this.blogs.update(id, data, updatedAt);
    await this.addresses.keep(page, updated.slug);
    const kept = filesOf(updated);
    await this.deletePhotos(filesOf(current).filter((url) => !kept.includes(url)));
    return updated;
  }

  async delete(id: string) {
    const blog = await this.findOrFail(id);
    await this.blogs.delete(id);
    await this.addresses.forget(id);
    await this.deletePhotos(filesOf(blog));
  }
}
