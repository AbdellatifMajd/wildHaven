import {
  ALL,
  compareDate,
  compareText,
  type ListConfig,
  type SortOption,
} from "@/hooks/use-list-controls";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";

export type ExperienceFilters = {
  type: typeof ALL | ExperienceType;
  status: typeof ALL | "published" | "draft";
};

type SortKey = "createdAt" | "title" | "price";

export const experienceListConfig: ListConfig<ExperienceDTO, ExperienceFilters, SortKey> = {
  searchText: (experience) => [experience.title, experience.slug, experience.startPoint ?? ""],
  initialFilters: { type: ALL, status: ALL },
  matchesFilters: (experience, filters) =>
    (filters.type === ALL || experience.type === filters.type) &&
    (filters.status === ALL || (filters.status === "published") === experience.published),
  sorters: {
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
    title: (a, b) => compareText(a.title, b.title),
    price: (a, b) => a.priceFrom - b.priceFrom,
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 12,
};

export const EXPERIENCE_SORT_OPTIONS = [
  { id: "recent", sort: { key: "createdAt", direction: "desc" } },
  { id: "oldest", sort: { key: "createdAt", direction: "asc" } },
  { id: "title", sort: { key: "title", direction: "asc" } },
  { id: "priceAsc", sort: { key: "price", direction: "asc" } },
  { id: "priceDesc", sort: { key: "price", direction: "desc" } },
] as const satisfies readonly SortOption<SortKey>[];
