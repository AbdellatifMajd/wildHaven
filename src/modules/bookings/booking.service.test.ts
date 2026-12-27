import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceFinder } from "@/modules/experiences/experience.guard";
import type { BookingRepository } from "./booking.repository";
import { createBookingSchema } from "./booking.schema";
import { BookingService } from "./booking.service";

/** Books an experience that has these formulas; returns the formula that would be stored. */
async function booked(formulas: string[] | null, formula?: string) {
  let stored: string | undefined;
  const bookings = { create: async (data: { formula?: string }) => (stored = data.formula) };
  const experiences = { findById: async () => ({ published: true, formulas }) };
  const service = new BookingService(
    bookings as unknown as BookingRepository,
    experiences as unknown as ExperienceFinder,
  );
  const request = createBookingSchema.parse({
    experienceId: "ck00000000000000000000000",
    date: "2999-01-01",
    adults: 2,
    children: 1,
    fullName: "Test Visitor",
    email: "visitor@example.test",
    phone: "+212 600 000 000",
    formula,
  });
  await service.request(request);
  return stored;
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
