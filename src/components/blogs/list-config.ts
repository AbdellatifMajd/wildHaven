import {
  ALL,
  compareDate,
  compareText,
  type ListConfig,
  type SortOption,
} from "@/hooks/use-list-controls";
import type { BlogDTO, BlogStatus } from "@/types/entities";

export type BlogFilters = { status: typeof ALL | BlogStatus };

type SortKey = "publishedAt" | "updatedAt" | "createdAt" | "title";

export const blogListConfig: ListConfig<BlogDTO, BlogFilters, SortKey> = {
  searchText: (blog) => [blog.title, blog.slug, blog.author?.name],
  initialFilters: { status: ALL },
  matchesFilters: (blog, filters) => filters.status === ALL || blog.status === filters.status,
  sorters: {
    publishedAt: (a, b) => compareDate(a.publishedAt, b.publishedAt),
    updatedAt: (a, b) => compareDate(a.updatedAt, b.updatedAt),
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
    title: (a, b) => compareText(a.title, b.title),
  },
  initialSort: { key: "publishedAt", direction: "desc" },
  initialPageSize: 12,
};

export const BLOG_SORT_OPTIONS = [
  { id: "published", sort: { key: "publishedAt", direction: "desc" } },
  { id: "updated", sort: { key: "updatedAt", direction: "desc" } },
  { id: "oldest", sort: { key: "createdAt", direction: "asc" } },
  { id: "title", sort: { key: "title", direction: "asc" } },
] as const satisfies readonly SortOption<SortKey>[];
