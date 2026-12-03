import { ALL, compareDate, compareText, type ListConfig } from "@/hooks/use-list-controls";
import type { TestimonialDTO, TestimonialStatus } from "@/types/entities";

/** Filter value for testimonials without an experience. */
export const GENERAL = "general";

export type TestimonialFilters = {
  status: typeof ALL | TestimonialStatus;
  /** ALL, GENERAL or an experience id. */
  experience: string;
};

export type TestimonialSortKey = "author" | "rating" | "createdAt";

export const testimonialListConfig: ListConfig<TestimonialDTO, TestimonialFilters, TestimonialSortKey> = {
  searchText: (testimonial) => [
    testimonial.authorName,
    testimonial.country,
    testimonial.content,
    testimonial.experience?.title,
  ],
  initialFilters: { status: ALL, experience: ALL },
  matchesFilters: (testimonial, filters) =>
    (filters.status === ALL || testimonial.status === filters.status) &&
    (filters.experience === ALL ||
      (filters.experience === GENERAL
        ? testimonial.experienceId === null
        : testimonial.experienceId === filters.experience)),
  sorters: {
    author: (a, b) => compareText(a.authorName, b.authorName),
    rating: (a, b) => a.rating - b.rating,
    createdAt: (a, b) => compareDate(a.createdAt, b.createdAt),
  },
  initialSort: { key: "createdAt", direction: "desc" },
  initialPageSize: 10,
};
