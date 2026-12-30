import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceFinder } from "@/modules/experiences/experience.guard";
import type { DecisionData, TestimonialData, TestimonialRepository } from "./testimonial.repository";
import { reviewState, tidyText } from "./testimonial.rules";
import { createTestimonialSchema, reviewSchema, updateTestimonialSchema, type UpdateTestimonialInput } from "./testimonial.schema";
import { TestimonialService } from "./testimonial.service";

const REVIEW = { authorName: "Test Author", rating: 2, content: "A text of the tests, long enough." };
const PHOTOS = ["/uploads/reviews/one.webp", "/uploads/reviews/two.webp"];

/** A service with one review in its database, and the photos that it deletes. */
function setUp(review: Partial<Record<string, unknown>> = {}) {
  const row: Record<string, unknown> = {
    id: "review", status: "PENDING", rejectedAt: null, rejectionReason: null, withdrawalRequestedAt: null, photos: PHOTOS, ...review,
  };
  const created: TestimonialData[] = [];
  const deleted: string[] = [];
  const repository = {
    findById: async (id: string) => (id === row.id ? { ...row } : null),
    create: async (data: TestimonialData) => (created.push(data), data),
    decide: async (_id: string, { withoutPhotos, ...data }: DecisionData) => {
      if (row.withdrawalRequestedAt) return false;
      Object.assign(row, data, withoutPhotos && { photos: null });
      return true;
    },
    setExperience: async (_id: string, experienceId: string | null) => void (row.experienceId = experienceId),
    delete: async () => void (row.id = null),
  };
  const experiences = { findById: async (id: string) => (id === "trip" ? { published: true } : null) };
  const service = new TestimonialService(
    repository as unknown as TestimonialRepository,
    experiences as unknown as ExperienceFinder,
    async (urls) => void deleted.push(...urls),
  );
  return { service, row, created, deleted };
}

const stateOf = (row: Record<string, unknown>) => reviewState(row as Parameters<typeof reviewState>[0]);

test("a review is published, then refused with its reason and without its photos", async () => {
  const { service, row, deleted } = setUp();
  await service.update("review", { decision: "publish" });
  assert.equal(stateOf(row), "APPROVED");
  assert.deepEqual(deleted, []);

  await service.update("review", { decision: "refuse", reason: "PERSONAL_DATA" });
  assert.equal(stateOf(row), "REFUSED");
  assert.equal(row.status, "PENDING", "the version online before this one knows no other status");
  assert.equal(row.rejectionReason, "PERSONAL_DATA");
  assert.equal(row.photos, null);
  assert.deepEqual(deleted, PHOTOS);
});

test("a refusal can be corrected", async () => {
  const { service, row } = setUp({ rejectedAt: new Date(), rejectionReason: "SPAM", photos: null });
  await service.update("review", { decision: "reopen" });
  assert.equal(stateOf(row), "PENDING");
  assert.equal(row.rejectionReason, null);
});

test("what its author withdrew never comes back", async () => {
  const { service, row, deleted } = setUp({ status: "APPROVED" });
  await service.update("review", { decision: "withdraw" });
  assert.equal(stateOf(row), "WITHDRAWN");
  assert.equal(row.rejectionReason, "WITHDRAWN");
  assert.deepEqual(deleted, PHOTOS);
  for (const change of [{ decision: "publish" }, { decision: "reopen" }, { decision: "refuse", reason: "SPAM" }] as const) {
    await assert.rejects(service.update("review", change), { status: 409 });
  }
  assert.equal(stateOf(row), "WITHDRAWN");
});

test("the team says which trip a review is about, or takes it away", async () => {
  const { service, row } = setUp();
  await service.update("review", { experienceId: "trip" });
  assert.equal(row.experienceId, "trip");
  await service.update("review", { experienceId: null });
  assert.equal(row.experienceId, null);
  await assert.rejects(service.update("review", { experienceId: "unknown" }), { status: 404 });
});

test("a deleted review leaves no photo behind, an unknown one is not found", async () => {
  const { service, deleted } = setUp();
  await assert.rejects(service.delete("another"), { status: 404 });
  await service.delete("review");
  assert.deepEqual(deleted, PHOTOS);
});

test("a review typed in by the team says so", async () => {
  const { service, created } = setUp();
  await service.create(createTestimonialSchema.parse({ ...REVIEW, publish: false, origin: "INVITE" }));
  await service.create(createTestimonialSchema.parse({ ...REVIEW, publish: true, experienceId: "trip" }));
  assert.deepEqual(created.map(({ origin, status }) => [origin, status]), [["TEAM", "PENDING"], ["TEAM", "APPROVED"]]);
  await assert.rejects(service.create(createTestimonialSchema.parse({ ...REVIEW, publish: true, experienceId: "unknown" })), { status: 404 });
});

test("nothing changes the words, the name or the rating of a review", () => {
  const refused: unknown[] = [
    { content: "Other words" },
    { rating: 5 },
    { authorName: "Somebody else" },
    { status: "APPROVED" },
    { decision: "publish", content: "Other words" },
    { experienceId: null, rating: 5 },
    {},
  ];
  for (const change of refused) assert.equal(updateTestimonialSchema.safeParse(change).success, false, JSON.stringify(change));
});

test("a refusal needs a reason, and the rating is not one", () => {
  const isAccepted = (change: unknown) => updateTestimonialSchema.safeParse(change).success;
  assert.ok(isAccepted({ decision: "refuse", reason: "OFFENSIVE" } satisfies UpdateTestimonialInput));
  assert.ok(!isAccepted({ decision: "refuse" }));
  assert.ok(!isAccepted({ decision: "refuse", reason: "LOW_RATING" }));
  assert.ok(!isAccepted({ decision: "refuse", reason: "WITHDRAWN" }), "only its author withdraws a review");
});

test("a review keeps its words, without what nobody sees", () => {
  assert.equal(tidyText("  First line\r\n\r\nSecond \u202Eline\u0000 ñ é 😀 \n"), "First line\n\nSecond line ñ é 😀");
  assert.equal(reviewSchema.parse({ ...REVIEW, country: "  " }).country, undefined);
  const lines = `${"a".repeat(999)}\r\n${"b".repeat(1000)}`;
  assert.equal(reviewSchema.parse({ ...REVIEW, content: lines }).content.length, 2000, "a line break counts once");
  for (const wrong of [{ content: "Too short" }, { content: "a".repeat(2001) }, { rating: 0 }, { rating: 6 }, { rating: 4.5 }, { authorName: " A " }]) {
    assert.equal(reviewSchema.safeParse({ ...REVIEW, ...wrong }).success, false, JSON.stringify(wrong).slice(0, 60));
  }
});
