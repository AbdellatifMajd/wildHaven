import type { FormTab } from "@/components/shared/form-tabs";
import { createBlogSchema } from "@/modules/blogs/blog.schema";
import type { BlogChanges } from "@/store/api/blogs-api";
import type { BlogDTO, BlogStatus } from "@/types/entities";
import type { ImageValue } from "@/types/images";
import { changedFields } from "@/utils/diff";
import { toFormData } from "@/utils/form-data";
import { optionalText } from "@/utils/validation";

export type BlogFormValues = {
  title: string;
  /** HTML produced by the editor ("" when empty). */
  content: string;
  status: BlogStatus;
  /** `datetime-local` value, in the browser's time zone. */
  publishedAt: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
};

/** Field order, tab by tab: used to open the first invalid tab and focus its first invalid control. */
export const BLOG_FIELDS = [
  "title",
  "content",
  "status",
  "publishedAt",
  "coverImage",
  "slug",
  "metaTitle",
  "metaDescription",
  "ogImage",
] as const;

export const BLOG_FIELD_TABS: Record<(typeof BLOG_FIELDS)[number], FormTab> = {
  title: "general",
  content: "general",
  status: "general",
  publishedAt: "general",
  coverImage: "images",
  slug: "seo",
  metaTitle: "seo",
  metaDescription: "seo",
  ogImage: "seo",
};

/** Minimum length of `content` in createBlogSchema (applied to the HTML string). */
export const CONTENT_MIN_LENGTH = 20;

/**
 * Backend schema without the files and without `authorId`, which the
 * dashboard never asks for (see `toCreateFormData`).
 */
export const blogFieldsSchema = createBlogSchema.omit({
  authorId: true,
  coverImage: true,
  ogImage: true,
});

type BlogFields = ReturnType<typeof blogFieldsSchema.parse>;

const pad = (value: number) => String(value).padStart(2, "0");

/** ISO date → `YYYY-MM-DDTHH:mm` in local time (value of a datetime-local input). */
export function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function toFormValues(blog?: BlogDTO): BlogFormValues {
  return {
    title: blog?.title ?? "",
    content: blog?.content ?? "",
    status: blog?.status ?? "DRAFT",
    publishedAt: toLocalInput(blog?.publishedAt ?? null),
    slug: blog?.slug ?? "",
    metaTitle: blog?.metaTitle ?? "",
    metaDescription: blog?.metaDescription ?? "",
  };
}

export const toImage = (path: string | null | undefined): ImageValue | null =>
  path ? { kind: "existing", url: path } : null;

export function toCandidate(values: BlogFormValues) {
  return {
    title: values.title,
    content: values.content,
    status: values.status,
    publishedAt: values.publishedAt ? new Date(values.publishedAt) : undefined,
    slug: optionalText(values.slug),
    metaTitle: optionalText(values.metaTitle),
    metaDescription: optionalText(values.metaDescription),
  };
}

/**
 * POST /api/admin/blogs (multipart). The backend schema still requires an
 * `authorId` field but the route replaces it with the authenticated user
 * (`currentUser(req).id`): the signed-in user's own id is sent to satisfy the
 * validation, never a value typed by the user.
 */
export function toCreateFormData(
  data: BlogFields,
  authorId: string,
  cover: ImageValue | null,
  og: ImageValue | null,
) {
  return toFormData(
    {
      title: data.title,
      content: data.content,
      status: data.status,
      publishedAt: data.publishedAt,
      slug: data.slug,
      metaTitle: data.metaTitle,
      metaDescription: data.metaDescription,
      authorId,
    },
    {
      coverImage: cover?.kind === "new" ? cover.file : null,
      ogImage: og?.kind === "new" ? og.file : null,
    },
  );
}

/**
 * PATCH /api/admin/blogs/:id (JSON): changed fields only. Empty slug or date
 * keep the current values (the API cannot clear a publication date).
 */
export function toUpdateChanges(blog: BlogDTO, values: BlogFormValues, data: BlogFields): BlogChanges {
  const baseline = {
    title: blog.title,
    content: blog.content,
    status: blog.status,
    slug: blog.slug,
    metaTitle: blog.metaTitle ?? "",
    metaDescription: blog.metaDescription ?? "",
    publishedAt: toLocalInput(blog.publishedAt),
  };
  const current = {
    title: data.title,
    content: data.content,
    status: data.status ?? blog.status,
    slug: data.slug ?? blog.slug,
    metaTitle: data.metaTitle ?? "",
    metaDescription: data.metaDescription ?? "",
    publishedAt: values.publishedAt || baseline.publishedAt,
  };

  const { publishedAt, ...changes } = changedFields(baseline, current);
  return publishedAt ? { ...changes, publishedAt: new Date(publishedAt) } : changes;
}
