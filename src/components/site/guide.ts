import { GUIDE_PAGE_TEXTS, type GuideTextField, type GuideTexts } from "@/modules/blogs/guide.texts";
import { faqSchema, isAnswered, readJson, type Question } from "@/modules/shared/content.schema";
import { stripHtml } from "@/utils/text";
import { shownPhoto } from "./content";
import { CARD_TEXT_MAX } from "./format";
import type { Locale } from "./i18n";
import { localizer, searchText, writtenIn } from "./localize";
import { toTranslations } from "./place";
import { wholeSentences } from "./seo-text";

/** A travel guide (table `Blog`) as the public site shows it, in one language. No server-only import. */
export type Guide = {
  id: string;
  slug: string;
  title: string;
  /** The short answer. */
  summary: string;
  /** HTML of the dashboard's editor, cleaned when it is saved. */
  content: string;
  photo: { src: string; alt: string } | null;
  faq: Question[];
  destinationId: string | null;
  tripIds: string[];
  /** Members of the team, by id: the page names them when they are public. */
  writerId: string | null;
  reviewerId: string | null;
  reviewedAt: string | null;
  metaTitle: string;
  metaDescription: string;
  publishedAt: string | null;
  /** Last change of the text itself. */
  changedAt: string;
  updatedAt: string;
  english: GuideTextField[];
  /** Languages in which the page is really written. */
  languages: Locale[];
};

export type GuideRow = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  content: string;
  coverImage: string | null;
  coverAlt: string | null;
  faq: unknown;
  destinationId: string | null;
  writerId: string | null;
  reviewerId: string | null;
  reviewedAt: Date | string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  translations: unknown;
  publishedAt: Date | string | null;
  contentUpdatedAt: Date | string | null;
  updatedAt: Date | string;
  experiences?: readonly { id: string }[];
};

export type GuideSource = { guide: Guide; translations: Partial<Record<string, Partial<GuideTexts>>> };

const toIso = (date: Date | string | null) => date && new Date(date).toISOString();

/** Day of the last change for a reader, to whom a text written before its publication is new that day. */
function changedAt({ publishedAt, contentUpdatedAt, updatedAt }: GuideRow) {
  const [published, changed] = [toIso(publishedAt), toIso(contentUpdatedAt)];
  if (published && changed) return published > changed ? published : changed;
  return changed ?? published ?? (toIso(updatedAt) as string);
}

export function toGuideSource(row: GuideRow): GuideSource {
  const cover = shownPhoto(row.coverImage);
  const source: GuideSource = {
    guide: {
      id: row.id,
      slug: row.slug,
      title: row.title,
      summary: row.summary?.trim() ?? "",
      content: row.content,
      photo: cover ? { src: cover, alt: row.coverAlt ?? "" } : null,
      faq: readJson(faqSchema, row.faq, []).filter(isAnswered),
      destinationId: row.destinationId,
      tripIds: (row.experiences ?? []).map(({ id }) => id),
      writerId: row.writerId,
      reviewerId: row.reviewerId,
      reviewedAt: toIso(row.reviewedAt),
      metaTitle: row.metaTitle ?? "",
      metaDescription: row.metaDescription ?? "",
      publishedAt: toIso(row.publishedAt),
      changedAt: changedAt(row),
      updatedAt: toIso(row.updatedAt) as string,
      english: [],
      languages: ["en"],
    },
    translations: toTranslations<GuideTexts>(row.translations),
  };
  const languages = writtenIn((locale) => localizeGuide(source, locale), isGuideTranslated);
  return { ...source, guide: { ...source.guide, languages } };
}

export function localizeGuide({ guide: source, translations }: GuideSource, locale: Locale): Guide {
  const t = translations[locale] ?? {};
  const { pick, text, english } = localizer<GuideTextField>(locale, t);
  return {
    ...source,
    title: text("title", source.title),
    summary: text("summary", source.summary),
    content: pick("content", stripHtml(t.content ?? "") ? t.content : undefined, source.content),
    photo: source.photo && { ...source.photo, alt: text("coverAlt", source.photo.alt) },
    faq: pick("faq", t.faq?.filter(isAnswered), source.faq),
    metaTitle: searchText(t.metaTitle, !!t.title?.trim(), source.metaTitle),
    metaDescription: searchText(t.metaDescription, !!(t.summary?.trim() || t.content?.trim()), source.metaDescription),
    english: english(),
  };
}

/** What a card or a search result says of a guide: its short answer, or its first sentences. */
export const guideSummary = ({ summary, content }: Pick<Guide, "summary" | "content">) =>
  summary || wholeSentences(stripHtml(content), CARD_TEXT_MAX);

/** Whether the page is really written in its language (see `isTranslated` in ./trip.ts). */
export const isGuideTranslated = ({ english }: Pick<Guide, "english">) =>
  !GUIDE_PAGE_TEXTS.some((field) => english.includes(field));
