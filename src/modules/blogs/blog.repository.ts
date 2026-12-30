import { toIds, toRelation } from "@/modules/destinations/page-links";
import { checkTaken, ofVersion } from "@/modules/shared/version";
import type { Blog, Prisma, PrismaClient } from "@prisma/client";
import type { CreateBlogInput, UpdateBlogInput } from "./blog.schema";

const siteOrder = [{ publishedAt: "desc" as const }, { createdAt: "desc" as const }];

const linkedIds = { experiences: { select: { id: true } } } as const satisfies Prisma.BlogInclude;
/** A guide as the public site reads it, with the ids of its experiences. */
export type PublishedGuide = Prisma.BlogGetPayload<{ include: typeof linkedIds }>;

/** What GET /api/blogs gives. A new column stays private until it is added here. */
const publicColumns = {
  id: true,
  title: true,
  slug: true,
  content: true,
  coverImage: true,
  status: true,
  publishedAt: true,
  metaTitle: true,
  metaDescription: true,
  ogImage: true,
  createdAt: true,
  updatedAt: true,
} as const satisfies Prisma.BlogSelect;
export type PublicBlog = Prisma.BlogGetPayload<{ select: typeof publicColumns }>;

/** What the dashboard reads: the experiences of the guide, by their names. */
const linkedPages = {
  experiences: { select: { id: true, title: true, slug: true, published: true }, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }] },
} as const satisfies Prisma.BlogInclude;
type Row = Prisma.BlogGetPayload<{ include: typeof linkedPages }>;

export type BlogWithPages = Blog & { experiences: { id: string; name: string; slug: string; published: boolean }[] };

const toBlog = ({ experiences, ...blog }: Row): BlogWithPages => ({
  ...blog,
  experiences: experiences.map(({ title, ...page }) => ({ ...page, name: title })),
});

/** Dates that the service writes. */
type Dates = { publishedAt?: Date | null; contentUpdatedAt?: Date | null };
export type BlogData = CreateBlogInput & Dates & { slug: string; content: string; authorId: string };
export type BlogChanges = Omit<UpdateBlogInput, "updatedAt"> & Dates & { ogImage?: string | null };

export interface BlogRepository {
  findPublishedGuides(): Promise<PublishedGuide[]>;
  findPublic(): Promise<PublicBlog[]>;
  findPublicBySlug(slug: string): Promise<PublicBlog | null>;
  findAll(): Promise<BlogWithPages[]>;
  findById(id: string): Promise<BlogWithPages | null>;
  findBySlug(slug: string): Promise<{ id: string } | null>;
  create(data: BlogData): Promise<BlogWithPages>;
  /** `openedAt`: refused when the guide was saved since. */
  update(id: string, data: BlogChanges, openedAt?: string): Promise<BlogWithPages>;
  delete(id: string): Promise<void>;
}

export class PrismaBlogRepository implements BlogRepository {
  constructor(private readonly db: PrismaClient) {}

  findPublishedGuides() {
    return this.db.blog.findMany({ where: { status: "PUBLISHED" }, include: linkedIds, orderBy: siteOrder });
  }

  findPublic() {
    return this.db.blog.findMany({ where: { status: "PUBLISHED" }, select: publicColumns, orderBy: siteOrder });
  }

  findPublicBySlug(slug: string) {
    return this.db.blog.findUnique({ where: { slug, status: "PUBLISHED" }, select: publicColumns });
  }

  async findAll() {
    return (await this.db.blog.findMany({ include: linkedPages, orderBy: siteOrder })).map(toBlog);
  }

  async findById(id: string) {
    const row = await this.db.blog.findUnique({ where: { id }, include: linkedPages });
    return row && toBlog(row);
  }

  findBySlug(slug: string) {
    return this.db.blog.findUnique({ where: { slug }, select: { id: true } });
  }

  async create({ experienceIds = [], ...data }: BlogData) {
    const row = await this.db.blog.create({
      data: { ...data, experiences: { connect: toIds(experienceIds) } },
      include: linkedPages,
    });
    return toBlog(row);
  }

  async update(id: string, { experiences, ...data }: BlogChanges, openedAt?: string) {
    const row = await this.db.$transaction(async (tx) => {
      if (openedAt) checkTaken(await tx.blog.updateMany(ofVersion(id, openedAt)));
      return tx.blog.update({
        where: { id },
        data: {
          ...data,
          // A change of the experiences alone is a change of the page too: Prisma does not date it.
          ...(experiences && { updatedAt: new Date(), experiences: toRelation(experiences) }),
        },
        include: linkedPages,
      });
    });
    return toBlog(row);
  }

  async delete(id: string) {
    await this.db.blog.delete({ where: { id } });
  }
}
