import assert from "node:assert/strict";
import { test } from "node:test";
import type { BlogRepository } from "./blog.repository";
import { createBlogSchema, updateBlogSchema, type CreateBlogInput } from "./blog.schema";
import { BlogService } from "./blog.service";

const [ONE, TWO] = ["/uploads/blogs/one.webp", "/uploads/blogs/two.webp"];
const LONG_AGO = new Date("2026-01-02T03:04:05.678Z");

type Row = Record<string, unknown> & { id: string; slug: string };

/** A service with one guide in its database, the photos that it deletes and the addresses that it keeps. */
function setUp(guide: Partial<Row> = {}) {
  const row: Row = {
    id: "guide-1",
    title: "Test guide",
    slug: "test-guide",
    summary: null,
    content: "",
    coverImage: null,
    ogImage: null,
    faq: null,
    translations: null,
    status: "DRAFT",
    publishedAt: null,
    contentUpdatedAt: null,
    reviewerId: null,
    reviewedAt: null,
    updatedAt: LONG_AGO,
    ...guide,
  };
  const rows = [row];
  const deleted: string[] = [];
  const former = new Map<string, string>();
  const find = (id: string) => rows.find((item) => item.id === id);
  const copy = (item: Row | undefined) => (item ? { ...item } : null);
  const written = (data: object) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
  const repository = {
    findById: async (id: string) => copy(find(id)),
    findBySlug: async (slug: string) => copy(rows.find((item) => item.slug === slug)),
    findPublicBySlug: async (slug: string) => copy(rows.find((item) => item.slug === slug && item.status === "PUBLISHED")),
    create: async (data: Omit<Row, "id">) => (rows.push({ id: "created", ...data } as Row), copy(rows.at(-1))),
    update: async (id: string, data: object) => copy(Object.assign(find(id)!, written(data))),
    delete: async (id: string) => void rows.splice(rows.indexOf(find(id)!), 1),
  };
  const addresses = {
    formerTarget: async (_kind: string, slug: string) => former.get(slug) ?? null,
    rememberSlug: async (_kind: string, slug: string, id: string) => void former.set(slug, id),
    forgetSlugs: async () => former.clear(),
  };
  const service = new BlogService(repository as unknown as BlogRepository, addresses, async (urls) => void deleted.push(...urls));
  return { service, row, rows, deleted, former };
}

const READY = { title: "Test guide", content: "<p>What to bring.</p>" } satisfies CreateBlogInput;

test("a draft needs a title only, and belongs to the account that creates it", async () => {
  const { service, rows } = setUp();
  await service.create(createBlogSchema.parse({ title: "  Que porter en hiver ?  " }), "account");
  const { title, slug, content, authorId, publishedAt } = rows[1];
  assert.deepEqual({ title, slug, content, authorId, publishedAt }, {
    title: "Que porter en hiver ?",
    slug: "que-porter-en-hiver",
    content: "",
    authorId: "account",
    publishedAt: null,
  });
  assert.equal(createBlogSchema.safeParse({ title: "ab" }).success, false);
});

test("nothing is published without an English title and an English text; a photo is only advice", async () => {
  const { service, rows } = setUp();
  const { title, content } = READY;
  await assert.rejects(service.create({ ...READY, translations: { nameFrom: "fr", fr: { title } }, status: "PUBLISHED" }, "account"), /titre en anglais/);
  await assert.rejects(service.create({ title, translations: { fr: { content } }, status: "PUBLISHED" }, "account"), /texte en anglais/);
  await service.create({ ...READY, status: "PUBLISHED" }, "account");
  assert.ok(rows[1].publishedAt instanceof Date);
});

test("a guide that is only a draft does not exist for the public API", async () => {
  const { service } = setUp({ ...READY });
  await assert.rejects(service.findForPublicApi("test-guide"), { status: 404 });
  await service.update("guide-1", { status: "PUBLISHED" });
  assert.equal((await service.findForPublicApi("test-guide")).id, "guide-1");
});

test("the date of the text moves with the text, and with nothing else", async () => {
  // MySQL gives the keys of a JSON object in another order.
  const faq = JSON.parse('[{"answer":"Boots.","question":"What shoes?"}]');
  const stored = { ...READY, summary: null, faq, translations: { es: { title: "Guía" }, fr: { title: "Guide" } }, contentUpdatedAt: LONG_AGO };
  const { service, row } = setUp(stored);
  const same = { ...READY, summary: "", faq: [{ question: "What shoes?", answer: "Boots." }], translations: { fr: { title: "Guide" }, es: { title: "Guía" } } };
  await service.update("guide-1", { ...same, coverImage: ONE, coverAlt: "Boots", metaTitle: "Boots", writerId: "member", experiences: { add: ["trip"], remove: [] }, status: "PUBLISHED" });
  assert.equal(row.contentUpdatedAt, LONG_AGO);
  await service.update("guide-1", { translations: { fr: { title: "Guide", content: "<p>Quoi emporter.</p>" }, es: { title: "Guía" } } });
  assert.notEqual(row.contentUpdatedAt, LONG_AGO);
});

test("the photo that is replaced or removed is deleted, and so is the share image that repeated it", async () => {
  const { service, row, deleted } = setUp({ coverImage: ONE, ogImage: ONE });
  await service.update("guide-1", { title: "Another title" });
  assert.deepEqual(deleted, []);
  await service.update("guide-1", { coverImage: TWO });
  assert.deepEqual([row.ogImage, deleted], [TWO, [ONE]]);
  await service.update("guide-1", { coverImage: null });
  assert.deepEqual([row.coverImage, row.ogImage, deleted], [null, null, [ONE, TWO]]);
});

test("a share image chosen on purpose stays when the photo changes", async () => {
  const { service, row, deleted } = setUp({ coverImage: ONE, ogImage: TWO });
  await service.update("guide-1", { coverImage: null });
  assert.deepEqual([row.ogImage, deleted], [TWO, [ONE]]);
});

test("the date of the check goes away with the name of who made it", async () => {
  const { service, row } = setUp();
  await service.update("guide-1", updateBlogSchema.parse({ reviewerId: "member", reviewedAt: "2026-12-02" }));
  assert.deepEqual([row.reviewerId, row.reviewedAt], ["member", new Date("2026-12-02T00:00:00Z")]);
  await service.update("guide-1", { reviewerId: null });
  assert.deepEqual([row.reviewerId, row.reviewedAt], [null, null]);
});

test("the address of a guide online only changes on demand, and the former one is kept", async () => {
  const { service, row, former } = setUp({ ...READY, status: "PUBLISHED", publishedAt: LONG_AGO });
  await service.update("guide-1", { title: "Another title" });
  assert.equal(row.slug, "test-guide");
  await service.update("guide-1", { slug: "another-title" });
  assert.deepEqual([row.slug, [...former]], ["another-title", [["test-guide", "guide-1"]]]);
});

test("a deleted guide leaves neither photo nor address behind, an unknown one is not found", async () => {
  const { service, rows, deleted } = setUp({ coverImage: ONE, ogImage: TWO });
  await assert.rejects(service.delete("another"), { status: 404 });
  await service.delete("guide-1");
  assert.deepEqual([rows.length, deleted], [0, [ONE, TWO]]);
});

test("a photo of the first site is accepted, a check that has not happened yet is refused", () => {
  const isAccepted = (change: unknown) => updateBlogSchema.safeParse(change).success;
  assert.ok(isAccepted({ coverImage: "/images/photos/a.jpg" }));
  assert.ok(isAccepted({ coverImage: null, destinationId: null, writerId: null, reviewedAt: null }));
  assert.ok(!isAccepted({ coverImage: "/uploads/experiences/one.webp" }));
  assert.ok(!isAccepted({ reviewedAt: "2199-01-01" }));
  assert.ok(!isAccepted({ reviewedAt: "yesterday" }));
});

test("a form opened before the last save is refused, and changes nothing", async () => {
  const { service, row } = setUp();
  await assert.rejects(service.update(row.id, { title: "Other guide", updatedAt: "2026-01-01T00:00:00.000Z" }), { status: 409, code: "CHANGED" });
  assert.equal(row.title, "Test guide");
  await service.update(row.id, { title: "Other guide", updatedAt: LONG_AGO.toISOString() });
  assert.equal(row.title, "Other guide");
});
