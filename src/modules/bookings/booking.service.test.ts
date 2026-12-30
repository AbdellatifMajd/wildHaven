import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceFinder } from "@/modules/experiences/experience.guard";
import type { BookingData, BookingRepository } from "./booking.repository";
import { bookableDays } from "./booking.rules";
import { adminCreateBookingSchema, createBookingSchema, updateBookingSchema } from "./booking.schema";
import { BookingService } from "./booking.service";

const REQUEST = {
  experienceId: "ck00000000000000000000000",
  date: new Date(Date.now() + 30 * 86_400_000).toISOString(),
  adults: 2,
  children: 1,
  fullName: "Test Visitor",
  email: "visitor@example.test",
  phone: "+212 600 000 000",
};

/** A service whose only trip has these formulas, and what it stores. */
function setUp(formulas: string[] | null = null, published = true) {
  const stored: BookingData[] = [];
  const bookings = { create: async (data: BookingData) => (stored.push(data), data) };
  const experiences = { findById: async () => ({ published, formulas }) };
  const service = new BookingService(
    bookings as unknown as BookingRepository,
    experiences as unknown as ExperienceFinder,
  );
  return { service, stored };
}

/** Books a trip that has these formulas; returns the formula that would be stored. */
async function booked(formulas: string[] | null, formula?: string) {
  const { service, stored } = setUp(formulas);
  await service.request(createBookingSchema.parse({ ...REQUEST, formula }));
  return stored[0].formula;
}

test("the chosen formula is stored with the request", async () => {
  assert.equal(await booked(["1-hour ride", "2-hour ride"], "2-hour ride"), "2-hour ride");
});

test("a formula is required when the experience has some, and must be one of them", async () => {
  await assert.rejects(booked(["1-hour ride"]));
  await assert.rejects(booked(["1-hour ride"], "Free ride"));
});

test("an experience without formulas is booked as before", async () => {
  assert.equal(await booked(null), undefined);
  await assert.rejects(booked(null, "1-hour ride"));
});

test("a request without a phone keeps an empty one, and the language of its page", async () => {
  const { service, stored } = setUp();
  await service.request(createBookingSchema.parse({ ...REQUEST, phone: undefined, locale: "es" }));
  assert.equal(stored[0].phone, "");
  assert.equal(stored[0].locale, "es");
  assert.match(stored[0].reference, /^WH-\d{6}-[0-9A-F]{6}$/);
});

test("a draft cannot be booked by a visitor, but the team may", async () => {
  await assert.rejects(setUp(null, false).service.request(createBookingSchema.parse(REQUEST)));
  const { service, stored } = setUp(null, false);
  await service.create(adminCreateBookingSchema.parse(REQUEST));
  assert.equal(stored.length, 1);
});

test("the team may leave the formula open, not invent one", async () => {
  const { service } = setUp(["1-hour ride"]);
  await service.create(adminCreateBookingSchema.parse(REQUEST));
  await assert.rejects(service.create(adminCreateBookingSchema.parse({ ...REQUEST, formula: "Free ride" })));
});

test("the longest identifiers of the experiences are accepted", () => {
  const experienceId = "seed_jbel-tasghimout-summit-hiking-adventure";
  assert.equal(createBookingSchema.parse({ ...REQUEST, experienceId }).experienceId, experienceId);
});

test("days are those of Morocco: from today to two years ahead", () => {
  // Half past eleven in the evening in London, already tomorrow in Marrakech.
  assert.deepEqual(bookableDays(new Date("2026-07-14T23:30:00Z")), { first: "2026-07-15", last: "2028-07-15" });

  const { first, last } = bookableDays();
  const accepts = (date: string) => createBookingSchema.safeParse({ ...REQUEST, date }).success;
  assert.equal(accepts(first), true);
  assert.equal(accepts(`${last}T00:00:00.000Z`), true);
  assert.equal(accepts("2020-01-01"), false);
  assert.equal(accepts("2999-01-01"), false);
  assert.equal(accepts(""), false);
});

test("spaces and capitals of an email address are no reason to refuse it", () => {
  assert.equal(createBookingSchema.parse({ ...REQUEST, email: " Visitor@Example.test " }).email, "visitor@example.test");
});

test("an unknown language is left out, a wrong phone number is refused", () => {
  assert.equal(createBookingSchema.parse({ ...REQUEST, locale: "de" }).locale, undefined);
  assert.equal(createBookingSchema.safeParse({ ...REQUEST, phone: "call me" }).success, false);
});

test("a visitor can neither choose the state of a request nor write the note of the team", () => {
  const parsed = createBookingSchema.parse({ ...REQUEST, status: "CONFIRMED", teamNote: "VIP" });
  assert.equal("status" in parsed || "teamNote" in parsed, false);
});

test("a booking taken on the phone needs one way to reach the traveller", () => {
  const accepts = (contact: object) => adminCreateBookingSchema.safeParse({ ...REQUEST, ...contact }).success;
  assert.equal(accepts({ email: "" }), true);
  assert.equal(accepts({ phone: undefined }), true);
  assert.equal(accepts({ email: "", phone: "" }), false);
});

test("what the window of the dashboard has checked is accepted by the server", () => {
  const checked = adminCreateBookingSchema.parse({ ...REQUEST, email: "", locale: "fr", teamNote: "" });
  assert.deepEqual(adminCreateBookingSchema.parse(JSON.parse(JSON.stringify(checked))), checked);
});

test("changing one thing leaves the others as they are; an empty note is removed", () => {
  assert.deepEqual(updateBookingSchema.parse({ status: "CONFIRMED" }), { status: "CONFIRMED" });
  assert.deepEqual(updateBookingSchema.parse({ teamNote: "  " }), { teamNote: null });
});

test("a booking is deleted for good, and only once", async () => {
  const left = new Set(["ck1", "ck2"]);
  const bookings = {
    findById: async (id: string) =>
      left.has(id) ? { id, formula: null, experience: { title: "Trek", type: "TREKKING", formulas: null, translations: null } } : null,
    delete: async (id: string) => void left.delete(id),
  };
  const service = new BookingService(bookings as unknown as BookingRepository, {} as ExperienceFinder);
  await service.delete("ck1");
  assert.deepEqual([...left], ["ck2"]);
  await assert.rejects(service.delete("ck1"), { status: 404 });
});
