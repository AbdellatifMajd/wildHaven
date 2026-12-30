import assert from "node:assert/strict";
import { test } from "node:test";
import type { Place } from "@/modules/shared/order";
import type { TeamRepository } from "./team.repository";
import { publishingNeeds } from "./team.rules";
import { createMemberSchema, updateMemberSchema } from "./team.schema";
import { TeamService } from "./team.service";

const PHOTO = "/uploads/team/one.webp";
const OTHER_PHOTO = "/uploads/team/two.webp";

type Row = Record<string, unknown> & { id: string; sortOrder: number };

/** A service with these members in its database, and the photos that it deletes. */
function setUp(...members: Partial<Row>[]) {
  const rows: Row[] = members.map((member, index) => ({
    id: `member-${index + 1}`,
    name: `Test member ${index + 1}`,
    role: null,
    bio: null,
    certifications: null,
    translations: null,
    photo: null,
    hasConsent: false,
    published: false,
    sortOrder: (index + 1) * 10,
    updatedAt: new Date("2026-01-02T03:04:05.678Z"),
    ...member,
  }));
  const deleted: string[] = [];
  const places: Place[] = [];
  const find = (id: string) => rows.find((row) => row.id === id) ?? null;
  const repository = {
    findAll: async () => rows.map((row) => ({ ...row })),
    findById: async (id: string) => (find(id) ? { ...find(id) } : null),
    lastPlace: async () => Math.max(0, ...rows.map(({ sortOrder }) => sortOrder)),
    create: async (data: Omit<Row, "id">) => (rows.push({ id: "created", ...data } as Row), data),
    update: async (id: string, data: Partial<Row>) => ({ ...Object.assign(find(id)!, data) }),
    setPlaces: async (changed: readonly Place[]) => void places.push(...changed),
    delete: async (id: string) => void rows.splice(rows.indexOf(find(id)!), 1),
  };
  const service = new TeamService(repository as unknown as TeamRepository, async (urls) => void deleted.push(...urls));
  return { service, rows, deleted, places };
}

test("a draft needs a name only, and takes the last place", async () => {
  const { service, rows } = setUp({}, {});
  await service.create(createMemberSchema.parse({ name: "  Test member  " }));
  assert.equal(rows[2].name, "Test member");
  assert.equal(rows[2].sortOrder, 30);
  assert.equal(createMemberSchema.safeParse({ name: " a " }).success, false);
});

test("nobody is published without their agreement", async () => {
  const { service, rows } = setUp({});
  await assert.rejects(service.create({ name: "Test member", published: true }), /accord/);
  await assert.rejects(service.update("member-1", { published: true }), /accord/);
  await service.update("member-1", { hasConsent: true, published: true });
  assert.equal(rows[0].published, true);
});

test("whoever takes back their agreement leaves the site with the same save", async () => {
  const { service, rows } = setUp({ hasConsent: true, published: true });
  await service.update("member-1", { hasConsent: false, published: true, name: "Another name" });
  assert.deepEqual([rows[0].hasConsent, rows[0].published, rows[0].name], [false, false, "Another name"]);
});

test("the photo of whoever takes back their agreement is deleted, even one sent with that save", async () => {
  const { service, rows, deleted } = setUp({ hasConsent: true, photo: PHOTO }, { photo: PHOTO });
  await service.update("member-1", { hasConsent: false, photo: OTHER_PHOTO });
  assert.equal(rows[0].photo, null);
  assert.deepEqual(deleted, [PHOTO, OTHER_PHOTO]);
  // A draft whose agreement is still awaited keeps its photo.
  await service.update("member-2", { hasConsent: false, name: "Another name" });
  assert.equal(rows[1].photo, PHOTO);
  assert.equal(deleted.length, 2);
});

test("a text written in French only prevents from publishing, not from saving", async () => {
  const translations = { fr: { role: "Guide", bio: "Un texte." } };
  const { service, rows } = setUp({ hasConsent: true, role: "Guide" });
  await service.update("member-1", { translations });
  await assert.rejects(service.update("member-1", { published: true }), /présentation en anglais/);
  await service.update("member-1", { bio: "A text.", published: true });
  assert.equal(rows[0].published, true);
  await assert.rejects(service.update("member-1", { bio: "" }), /présentation en anglais/);
  await service.update("member-1", { bio: "", translations: {} });
});

test("what is missing is said in the order of the form", () => {
  const texts = { role: "", bio: " " };
  assert.deepEqual(publishingNeeds({ ...texts, hasConsent: true, translations: {} }), []);
  assert.deepEqual(publishingNeeds({ ...texts, hasConsent: false, translations: { es: { bio: "Un texto", role: "Guía" } } }), ["role", "bio", "hasConsent"]);
});

test("the photo that is replaced or removed is deleted, the one that stays is not", async () => {
  const { service, deleted } = setUp({ photo: PHOTO });
  await service.update("member-1", { name: "Another name" });
  await service.update("member-1", { photo: PHOTO });
  assert.deepEqual(deleted, []);
  await service.update("member-1", { photo: OTHER_PHOTO });
  assert.deepEqual(deleted, [PHOTO]);
  await service.update("member-1", { photo: null });
  assert.deepEqual(deleted, [PHOTO, OTHER_PHOTO]);
});

test("a deleted member leaves no photo behind, an unknown one is not found", async () => {
  const { service, rows, deleted } = setUp({ photo: PHOTO });
  await assert.rejects(service.delete("another"), { status: 404 });
  await assert.rejects(service.update("another", {}), { status: 404 });
  await service.delete("member-1");
  assert.deepEqual([rows.length, deleted], [0, [PHOTO]]);
});

test("the order writes the places that change, for the whole list only", async () => {
  const { service, places } = setUp({}, {}, {});
  await service.reorder(["member-1", "member-3", "member-2"]);
  assert.deepEqual(places.map(({ id, sortOrder }) => [id, sortOrder]), [["member-3", 20], ["member-2", 30]]);
  await assert.rejects(service.reorder(["member-1", "member-2"]), { status: 409 });
});

test("languages are codes, a photo is one of the team, the rest is refused", () => {
  const isAccepted = (change: unknown) => updateMemberSchema.safeParse(change).success;
  assert.ok(isAccepted({ languages: ["ber", "fr"], photo: PHOTO }));
  assert.ok(isAccepted({ photo: null }));
  assert.ok(!isAccepted({ languages: ["Berber"] }));
  assert.ok(!isAccepted({ photo: "/uploads/experiences/one.webp" }));
  assert.ok(!isAccepted({ photo: "https://example.com/one.webp" }));
  assert.ok(!isAccepted({ translations: { es: { bio: "a".repeat(3001) } } }));
});
