import assert from "node:assert/strict";
import { test } from "node:test";
import type { BlogDTO } from "@/types/entities";
import { missingNeeds, toChanges } from "../destinations/page-form/page-model";
import { GUIDE, isUnreadable, toGuideRow, withCover, type GuideForm } from "./guide-model";
import { automaticSearchTexts } from "./search-texts";

const COVER = "/uploads/blogs/one.webp";
const NOW = "2026-12-30T10:00:00.000Z";

const STORED: BlogDTO = {
  id: "guide",
  title: "Which bag to take?",
  slug: "which-bag-to-take",
  summary: "A light one.",
  content: "<p>An English text.</p>",
  coverImage: COVER,
  coverAlt: "A bag",
  faq: null,
  status: "DRAFT",
  publishedAt: null,
  metaTitle: null,
  metaDescription: null,
  ogImage: null,
  translations: { fr: { title: "Quel sac prendre ?", coverAlt: "Un sac" } },
  authorId: "account",
  destinationId: "destination",
  writerId: "writer",
  reviewerId: "reviewer",
  reviewedAt: "2026-12-02T00:00:00.000Z",
  contentUpdatedAt: "2026-12-01T00:00:00.000Z",
  experiences: [{ id: "a", name: "a", slug: "a", published: true }],
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-02T00:00:00.000Z",
};

const opened = GUIDE.toForm(STORED);
const changesOf = (change: Partial<GuideForm>) => toChanges(GUIDE, opened, { ...opened, ...change });
const file = new File(["photo"], "photo.webp", { type: "image/webp" });

test("a guide that nobody touched sends nothing", () => {
  assert.deepEqual(changesOf({}), {});
});

test("people, date, destination and experiences are sent when they change", () => {
  assert.deepEqual(changesOf({ writerId: null, reviewedAt: "2026-12-30", destinationId: "other", experienceIds: ["b"] }), {
    writerId: null,
    reviewedAt: "2026-12-30",
    destinationId: "other",
    experiences: { add: ["b"], remove: ["a"] },
  });
  // Without a person who checked it, there is no date.
  assert.deepEqual(changesOf({ reviewerId: null }), { reviewerId: null, reviewedAt: null });
});

test("a photo that is replaced travels as a file, without the description of the former one", async () => {
  const form = { ...opened, ...withCover(opened, { kind: "new", file, previewUrl: "blob:one" }) };
  const changes = toChanges(GUIDE, opened, form);
  assert.deepEqual(changes, { coverImage: "file", coverAlt: "", translations: { fr: { title: "Quel sac prendre ?" } } });
  const body = GUIDE.toBody(form, changes) as FormData;
  assert.equal(await (body.get("photo") as File).text(), "photo");
  assert.deepEqual(changesOf({ cover: null }), { coverImage: null });
});

test("a title and a text in English are needed, a photo is not", () => {
  assert.deepEqual(missingNeeds(GUIDE, { ...opened, cover: null }), []);
  assert.deepEqual(missingNeeds(GUIDE, GUIDE.toForm()).map(({ path }) => path), ["texts.en.title", "texts.en.content"]);
  // The editor's own empty paragraph is no text.
  const empty = { ...opened, texts: { ...opened.texts, en: { ...opened.texts.en, content: "<p></p>" } } };
  assert.deepEqual(missingNeeds(GUIDE, empty).map(({ need }) => need), ["content"]);
});

test("a mistake is told on its own field", () => {
  assert.deepEqual(GUIDE.issuesOf(opened), []);
  const form = { ...opened, reviewedAt: "2999-01-01", texts: { ...opened.texts, es: { ...opened.texts.es, summary: "x".repeat(601) } } };
  assert.deepEqual(GUIDE.issuesOf(form).map(({ path }) => path).sort(), ["reviewedAt", "texts.es.summary"]);
});

test("the preview of a draft bears the date that it would have", () => {
  const row = toGuideRow({ ...opened, cover: { kind: "new", file, previewUrl: "blob:one" } }, STORED, NOW);
  assert.deepEqual([row.publishedAt, row.contentUpdatedAt, row.coverImage], [NOW, STORED.contentUpdatedAt, "blob:one"]);
  assert.equal(toGuideRow(opened, { ...STORED, publishedAt: "2026-12-05T00:00:00.000Z" }, NOW).publishedAt, "2026-12-05T00:00:00.000Z");
});

test("Google gets the title and the short answer, in the language of the page", () => {
  assert.match(automaticSearchTexts(opened, "en").title, /^Which bag to take\? \| Wild Haven$/);
  assert.equal(automaticSearchTexts(opened, "en").description, "A light one.");
  assert.match(automaticSearchTexts(opened, "fr").title, /^Quel sac prendre/);
});

test("texts changed by hand in the database are announced", () => {
  assert.equal(isUnreadable(STORED), false);
  assert.equal(isUnreadable({ ...STORED, translations: [] }), true);
});
