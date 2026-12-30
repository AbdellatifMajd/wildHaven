import { createBlogSchema, guideTranslationsSchema } from "@/modules/blogs/blog.schema";
import { guideNeeds } from "@/modules/blogs/guide.rules";
import { GUIDE_PAGE_TEXTS, GUIDE_TEXTS, type GuideTexts } from "@/modules/blogs/guide.texts";
import { readTexts } from "@/modules/destinations/page-texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { BlogDTO } from "@/types/entities";
import { imageSrc, type ImageValue } from "@/types/images";
import { toFormPath, toTextPayload, withFiles, type PageModel } from "../destinations/page-form/page-model";
import type { GuideRow } from "../site/guide";

/** State of the form of a travel guide (table `Blog`), and what it sends to the API. */

export type GuideForm = {
  texts: Record<ContentLocale, GuideTexts>;
  cover: ImageValue | null;
  destinationId: string | null;
  experienceIds: string[];
  /** Members of the team. */
  writerId: string | null;
  reviewerId: string | null;
  /** "2026-12-30"; empty: not told. */
  reviewedAt: string;
  slug: string;
};

const TITLE = "title";

const toForm = (saved?: BlogDTO): GuideForm => ({
  texts: readTexts(GUIDE_TEXTS, TITLE, saved),
  cover: saved?.coverImage ? { kind: "existing", url: saved.coverImage } : null,
  destinationId: saved?.destinationId ?? null,
  experienceIds: (saved?.experiences ?? []).map(({ id }) => id),
  writerId: saved?.writerId ?? null,
  reviewerId: saved?.reviewerId ?? null,
  reviewedAt: saved?.reviewedAt?.slice(0, 10) ?? "",
  slug: saved?.slug ?? "",
});

const toPayload = ({ texts, cover, destinationId, experienceIds, writerId, reviewerId, reviewedAt, slug }: GuideForm) => ({
  ...toTextPayload(GUIDE_TEXTS, TITLE, texts),
  // The server gives its address to a new file.
  coverImage: cover && (cover.kind === "new" ? "file" : cover.url),
  destinationId,
  // Ticked again after having been unticked, an experience changes nothing.
  experienceIds: experienceIds.toSorted(),
  writerId,
  reviewerId,
  reviewedAt: (reviewerId && reviewedAt) || null,
  slug: slug || undefined,
});

/** The photo comes from the dashboard itself; a new one has no address yet. */
const checkedSchema = createBlogSchema.omit({ coverImage: true });

export const GUIDE: PageModel<GuideForm, BlogDTO> = {
  kind: "guide",
  specs: GUIDE_TEXTS,
  pageTexts: GUIDE_PAGE_TEXTS,
  nameOf: ({ title }) => title,
  isOnline: ({ status }) => status === "PUBLISHED",
  toForm,
  toPayload,
  issuesOf(form) {
    const result = checkedSchema.safeParse(toPayload(form), { reportInput: true });
    return (result.error?.issues ?? []).map((issue) => ({ issue, path: toFormPath(GUIDE_TEXTS, TITLE, form.texts, issue.path) }));
  },
  needsOf({ texts }) {
    const missing = guideNeeds(texts.en);
    return GUIDE_PAGE_TEXTS.map((need) => ({ need, path: `texts.en.${need}`, isDone: !missing.includes(need) }));
  },
  filesOf: ({ cover }) => (cover?.kind === "new" ? [cover.file] : []),
  toBody: (form, data) => withFiles(data, "photo", GUIDE.filesOf(form)),
  publication: (isOnline) => ({ status: isOnline ? "PUBLISHED" : "DRAFT" }),
};

/** Whether some texts that are stored cannot be read (changed by hand): the form shows them empty. */
export const isUnreadable = ({ translations }: BlogDTO) => !guideTranslationsSchema.safeParse(translations ?? {}).success;

/** Another photo has another description. */
export const withCover = ({ texts }: GuideForm, cover: ImageValue | null): Pick<GuideForm, "cover" | "texts"> => ({
  cover,
  texts: { en: { ...texts.en, coverAlt: "" }, fr: { ...texts.fr, coverAlt: "" }, es: { ...texts.es, coverAlt: "" } },
});

/** What the site would read if the form were saved now. `now`: the date that a guide would have if it were published. */
export function toGuideRow(form: GuideForm, saved?: BlogDTO, now = new Date(0).toISOString()): GuideRow {
  const payload = toPayload(form) as unknown as GuideRow;
  return {
    ...payload,
    id: saved?.id ?? "preview",
    slug: form.slug || "preview",
    coverImage: form.cover && imageSrc(form.cover),
    experiences: form.experienceIds.map((id) => ({ id })),
    publishedAt: saved?.publishedAt ?? now,
    contentUpdatedAt: saved?.contentUpdatedAt ?? null,
    updatedAt: saved?.updatedAt ?? now,
  };
}
