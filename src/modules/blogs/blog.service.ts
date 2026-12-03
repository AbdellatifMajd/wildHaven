import { notFound } from "@/lib/errors";
import { slugify } from "@/lib/slugify";
import type { BlogRepository } from "./blog.repository";
import type { CreateBlogInput, UpdateBlogInput, BlogFilters } from "./blog.schema";

export class BlogService {
  constructor(private readonly blogs: BlogRepository) {}

  list(filters: BlogFilters) {
    return this.blogs.findAll(filters);
  }

  listPublished() {
    return this.blogs.findAll({ status: "PUBLISHED" });
  }

  async findOrFail(id: string) {
    const blog = await this.blogs.findById(id);
    if (!blog) throw notFound("Article");
    return blog;
  }

  async findPublishedBySlug(slug: string) {
    const blog = await this.blogs.findBySlug(slug);
    if (blog?.status !== "PUBLISHED") throw notFound("Article");
    return blog;
  }

create(input: CreateBlogInput, authorId: string) {
  return this.blogs.create({
    ...input,
    authorId,
    slug: input.slug ?? slugify(input.title),
    publishedAt: this.resolvePublishedAt(input),
  });
}

  async update(id: string, input: UpdateBlogInput) {
    const blog = await this.findOrFail(id);
    return this.blogs.update(id, {
      ...input,
      publishedAt: this.resolvePublishedAt(input, blog.publishedAt),
    });
  }

  async delete(id: string) {
    await this.findOrFail(id);
    await this.blogs.delete(id);
  }

  // Date fournie > déjà publiée (on garde) > première publication (maintenant)
  private resolvePublishedAt(input: UpdateBlogInput, current: Date | null = null) {
    if (input.publishedAt) return input.publishedAt;
    if (input.status === "PUBLISHED" && !current) return new Date();
    return undefined;
  }
}