import type { PrismaClient, Blog } from "@prisma/client";
import type { CreateBlogInput, UpdateBlogInput, BlogFilters } from "./blog.schema";

export type BlogWithAuthor = Blog & { author: { name: string } };
export type BlogData = CreateBlogInput & { slug: string; authorId: string };

export interface BlogRepository {
  findAll(filters: BlogFilters): Promise<BlogWithAuthor[]>;
  findById(id: string): Promise<BlogWithAuthor | null>;
  findBySlug(slug: string): Promise<BlogWithAuthor | null>;
  create(data: BlogData): Promise<Blog>;
  update(id: string, data: UpdateBlogInput): Promise<Blog>;
  delete(id: string): Promise<void>;
}

const withAuthor = { author: { select: { name: true } } } as const;

export class PrismaBlogRepository implements BlogRepository {
  constructor(private readonly db: PrismaClient) {}

  findAll(filters: BlogFilters) {
    return this.db.blog.findMany({
      where: filters,
      include: withAuthor,
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    });
  }

  findById(id: string) {
    return this.db.blog.findUnique({ where: { id }, include: withAuthor });
  }

  findBySlug(slug: string) {
    return this.db.blog.findUnique({ where: { slug }, include: withAuthor });
  }

  create(data: BlogData) {
    return this.db.blog.create({ data });
  }

  update(id: string, data: UpdateBlogInput) {
    return this.db.blog.update({ where: { id }, data });
  }

  async delete(id: string) {
    await this.db.blog.delete({ where: { id } });
  }
}

