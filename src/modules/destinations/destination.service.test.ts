import assert from "node:assert/strict";
import { test } from "node:test";
import type { Place } from "@/modules/shared/order";
import type { DestinationRepository } from "./destination.repository";
import { createDestinationSchema, updateDestinationSchema, type CreateDestinationInput } from "./destination.schema";
import { DestinationService } from "./destination.service";

const [ONE, TWO] = ["/uploads/destinations/one.webp", "/uploads/destinations/two.webp"];
const LONG_AGO = new Date("2026-01-02T03:04:05.678Z");

type Row = Record<string, unknown> & { id: string; slug: string; sortOrder: number };

/** A service with these destinations in its database, the photos that it deletes and the addresses that it keeps. */
function setUp(...destinations: Partial<Row>[]) {
  const rows: Row[] = destinations.map((destination, index) => ({
    id: `place-${index + 1}`,
    name: `Test place ${index + 1}`,
    slug: `test-place-${index + 1}`,
    description: "",
    images: [],
    translations: null,
    published: false,
    publishedAt: null,
    sortOrder: (index + 1) * 10,
    updatedAt: LONG_AGO,
    ...destination,
  }));
  const deleted: string[] = [];
  const places: Place[] = [];
  /** Id of the page, by former address. */
  const former = new Map<string, string>();
  const find = (id: string) => rows.find((row) => row.id === id);
  const copy = (row: Row | undefined) => (row ? { ...row } : null);
  const written = (data: object) => Object.fromEntries(Object.entries(data).filter(([, value]) => value !== undefined));
  const repository = {
    findAll: async () => rows.map((row) => ({ ...row })),
    findById: async (id: string) => copy(find(id)),
    findBySlug: async (slug: string) => copy(rows.find((row) => row.slug === slug)),
    lastPlace: async () => Math.max(0, ...rows.map(({ sortOrder }) => sortOrder)),
    create: async (data: Omit<Row, "id">) => (rows.push({ id: "created", ...data } as Row), copy(rows.at(-1))),
    update: async (id: string, data: object) => copy(Object.assign(find(id)!, written(data))),
    setPlaces: async (changed: readonly Place[]) => void places.push(...changed),
    delete: async (id: string) => void rows.splice(rows.indexOf(find(id)!), 1),
  };
  const addresses = {
    formerTarget: async (_kind: string, slug: string) => former.get(slug) ?? null,
    rememberSlug: async (_kind: string, slug: string, id: string, current: string) => {
      former.delete(current);
      former.set(slug, id);
    },
    forgetSlugs: async (_kind: string, id: string) => [...former].forEach(([slug, target]) => target === id && former.delete(slug)),
  };
  const service = new DestinationService(repository as unknown as DestinationRepository, addresses, async (urls) => void deleted.push(...urls));
  return { service, rows, deleted, places, former };
}

const READY = { name: "Test valley", description: "<p>A valley.</p>", images: [ONE] } satisfies CreateDestinationInput;

test("a draft needs a name only, and takes the last place", async () => {
  const { service, rows } = setUp({}, {});
  await service.create(createDestinationSchema.parse({ name: "  Vallée d'essai  " }));
  const { name, slug, description, images, sortOrder, publishedAt } = rows[2];
  assert.deepEqual({ name, slug, description, images, sortOrder, publishedAt }, {
    name: "Vallée d'essai",
    slug: "vallee-d-essai",
    description: "",
    images: [],
    sortOrder: 30,
    publishedAt: null,
  });
  assert.equal(createDestinationSchema.safeParse({ name: " a " }).success, false);
});

test("nothing is published without an English name, an English description and a photo", async () => {
  const { service, rows } = setUp({});
  const { name, description, images } = READY;
  await assert.rejects(service.create({ ...READY, translations: { nameFrom: "fr", fr: { name } }, published: true }), /nom en anglais/);
  await assert.rejects(service.create({ name, images, published: true }), /description en anglais/);
  await assert.rejects(service.create({ name, images, description: "<p> </p>", published: true }), /description en anglais/);
  await assert.rejects(service.create({ name, description, published: true }), /photo/);
  assert.equal(rows.length, 1);
  await service.update("place-1", { ...READY, published: true });
  assert.ok(rows[0].publishedAt instanceof Date);
});

test("a page online keeps its essentials, but one that never had a photo can still be corrected", async () => {
  const { service, rows } = setUp({ ...READY, published: true, publishedAt: LONG_AGO }, { ...READY, images: [], published: true, publishedAt: LONG_AGO });
  await assert.rejects(service.update("place-1", { description: "" }), /description en anglais/);
  await assert.rejects(service.update("place-1", { images: [] }), /photo/);
  await service.update("place-2", { description: "<p>Corrected.</p>" });
  assert.equal(rows[1].description, "<p>Corrected.</p>");
  await service.update("place-1", { published: false, description: "" });
  assert.equal(rows[0].published, false);
});

test("the date of the first publication never moves", async () => {
  const { service, rows } = setUp({ ...READY, publishedAt: LONG_AGO });
  await service.update("place-1", { published: true });
  assert.equal(rows[0].publishedAt, LONG_AGO);
});

test("the address follows the name of a draft, whatever its language, until the first publication", async () => {
  const { service, rows, former } = setUp();
  await service.create({ name: "Vallée d'essai", translations: { nameFrom: "fr", fr: { name: "Vallée d'essai" } } });
  await service.update("created", { name: "Test valley", translations: { fr: { name: "Vallée d'essai" } } });
  assert.equal(rows[0].slug, "test-valley");
  assert.equal(former.size, 0);
  await service.update("created", { ...READY, published: true });
  await service.update("created", { name: "Another name" });
  assert.equal(rows[0].slug, "test-valley");
});

test("an address that visitors know still leads to its page, and to nobody else's", async () => {
  const { service, rows, former } = setUp({ ...READY, slug: "test-valley", published: true, publishedAt: LONG_AGO }, {});
  await service.update("place-1", { slug: "another-valley" });
  assert.deepEqual([...former], [["test-valley", "place-1"]]);
  await assert.rejects(service.update("place-2", { slug: "test-valley" }), /mène déjà/);
  await assert.rejects(service.create({ name: "Other", slug: "another-valley" }), /mène déjà/);
  await service.create({ name: "Test valley" });
  assert.equal(rows[2].slug, "test-valley-2");
  await service.update("place-1", { slug: "test-valley" });
  assert.deepEqual([...former], [["another-valley", "place-1"]]);
});

test("the HTML that the editor cannot write is taken away, in every language", async () => {
  const { service, rows } = setUp();
  const html = '<p onclick="x()">Text<script>alert(1)</script></p>';
  await service.create({ name: "Test valley", description: html, translations: { fr: { description: html, name: "Essai" }, es: { name: "Prueba" } } });
  assert.equal(rows[0].description, "<p>Text</p>");
  assert.deepEqual(rows[0].translations, { fr: { description: "<p>Text</p>", name: "Essai" }, es: { name: "Prueba" } });
});

test("a photo that leaves the gallery is deleted, the others stay", async () => {
  const { service, deleted } = setUp({ images: [ONE, TWO] });
  await service.update("place-1", { name: "Another name" });
  await service.update("place-1", { images: [TWO, ONE] });
  assert.deepEqual(deleted, []);
  await service.update("place-1", { images: [TWO] });
  assert.deepEqual(deleted, [ONE]);
});

test("a deleted destination leaves neither photo nor address behind, an unknown one is not found", async () => {
  const { service, rows, deleted, former } = setUp({ images: [ONE], published: true, publishedAt: LONG_AGO, ...{ description: "<p>A valley.</p>" } });
  await service.update("place-1", { slug: "moved" });
  await assert.rejects(service.delete("another"), { status: 404 });
  await assert.rejects(service.update("another", {}), { status: 404 });
  await service.delete("place-1");
  assert.deepEqual([rows.length, deleted, former.size], [0, [ONE], 0]);
});

test("the order writes the places that change, for the whole list only", async () => {
  const { service, places } = setUp({}, {}, {});
  await service.reorder(["place-1", "place-3", "place-2"]);
  assert.deepEqual(places.map(({ id, sortOrder }) => [id, sortOrder]), [["place-3", 20], ["place-2", 30]]);
  await assert.rejects(service.reorder(["place-1", "place-2"]), { status: 409 });
});

test("a position is in Morocco, a photo is one of the destinations or of the first site, the rest is refused", () => {
  const isAccepted = (change: unknown) => updateDestinationSchema.safeParse(change).success;
  assert.ok(isAccepted({ position: [-7.92, 31.14], images: [ONE, "/images/photos/a.jpg"] }));
  assert.ok(isAccepted({ position: null }));
  assert.ok(!isAccepted({ position: [31.14, -7.92] }));
  assert.ok(!isAccepted({ images: ["/uploads/experiences/one.webp"] }));
  assert.ok(!isAccepted({ slug: "Not an address" }));
  assert.ok(!isAccepted({ translations: { es: { metaTitle: "a".repeat(61) } } }));
});

test("two people change the photos: the second one never brings back a photo that the first one deleted", async () => {
  const { service, rows, deleted } = setUp({ images: [ONE, TWO] });
  const [opened, savedAt] = [LONG_AGO, new Date("2026-01-03T00:00:00.000Z")].map((date) => date.toISOString());
  await service.update("place-1", { images: [ONE], updatedAt: opened });
  rows[0].updatedAt = new Date(savedAt);
  assert.deepEqual(deleted, [TWO]);
  await assert.rejects(service.update("place-1", { images: [TWO, ONE], updatedAt: opened }), { status: 409, code: "CHANGED" });
  assert.deepEqual([rows[0].images, deleted], [[ONE], [TWO]]);
  await service.update("place-1", { name: "Other name", updatedAt: savedAt });
  assert.equal(rows[0].name, "Other name");
});
