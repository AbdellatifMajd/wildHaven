import assert from "node:assert/strict";
import { before, test } from "node:test";
import { readSignedToken, signedToken } from "@/lib/signed-link";
import type { BookingRepository } from "@/modules/bookings/booking.repository";
import type { ExperienceFinder } from "@/modules/experiences/experience.guard";
import type { TestimonialService } from "@/modules/testimonials/testimonial.service";
import type { InviteData, InviteRepository, ReviewData } from "./invite.repository";
import { createInviteSchema } from "./invite.schema";
import { InviteService } from "./invite.service";

const DAY_MS = 86_400_000;
const TRIP = { title: "Test trip", formulas: null, translations: { fr: { title: "Trajet des tests" } } };
const REVIEW: ReviewData = { authorName: "Test Author", country: undefined, rating: 1, content: "A text of the tests.", locale: "fr", photos: [] };

before(() => {
  process.env.JWT_SECRET ??= "a-secret-for-the-tests-of-32-characters-or-more";
});

type Row = InviteData & { id: string; usedAt: Date | null; revokedAt: Date | null; createdAt: Date; testimonial: Record<string, unknown> | null };

/** A service over a table in memory, whose clock can be moved. */
function setUp() {
  const rows = new Map<string, Row>();
  const clock = { now: new Date("2026-05-01T10:00:00Z") };
  const show = (row: Row) => ({ ...row, experience: TRIP, booking: null });
  const repository = {
    findAll: async () => [...rows.values()].map(show),
    findById: async (id: string) => (rows.has(id) ? show(rows.get(id)!) : null),
    create: async (data: InviteData) => {
      const id = `cinvite${String(rows.size + 1).padStart(18, "0")}`;
      rows.set(id, { ...data, id, usedAt: null, revokedAt: null, createdAt: clock.now, testimonial: null });
      return show(rows.get(id)!);
    },
    async replace(id: string, data: InviteData) {
      rows.get(id)!.revokedAt ??= clock.now;
      return this.create(data);
    },
    revoke: async (id: string) => {
      const row = rows.get(id)!;
      if (row.usedAt) return false;
      row.revokedAt = clock.now;
      return true;
    },
    delete: async (id: string) => void rows.delete(id),
    // One step, as the conditional UPDATE of the database.
    use: async (id: string, review: ReviewData, now: Date) => {
      const row = rows.get(id);
      if (!row || row.usedAt || row.revokedAt || row.expiresAt <= now) return false;
      row.usedAt = now;
      row.testimonial = { id: "review", status: "PENDING", rejectedAt: null, rejectionReason: null, withdrawalRequestedAt: null, ...review };
      return true;
    },
  };
  const bookings = { findById: async (id: string) => (id === "booking" ? { experienceId: "booked-trip" } : null) };
  const experiences = { findById: async (id: string) => (id === "trip" ? { id: "trip", published: true } : null) };
  const testimonials = {
    update: async () => {
      const row = [...rows.values()].find(({ testimonial }) => testimonial);
      Object.assign(row!.testimonial!, { withdrawalRequestedAt: clock.now, rejectionReason: "WITHDRAWN" });
    },
  };
  const service = new InviteService(
    repository as unknown as InviteRepository,
    bookings as unknown as BookingRepository,
    experiences as unknown as ExperienceFinder,
    testimonials as unknown as TestimonialService,
    () => clock.now,
  );
  return { service, rows, clock };
}

const forTraveller = (input: object) => createInviteSchema.parse({ recipient: "Test", locale: "fr", ...input });
const tokenOf = ({ url }: { url: string }) => url.split("/").at(-1)!;
/** A link, its token, and the service it belongs to. */
async function sent() {
  const context = setUp();
  const invite = await context.service.create(forTraveller({ experienceId: "trip" }));
  return { ...context, invite, token: tokenOf(invite) };
}
const CLOSED = { status: 410 };

test("a link is made from a trip or from a booking, in the language of the traveller", async () => {
  const { service } = setUp();
  const invite = await service.create(forTraveller({ experienceId: "trip" }));
  assert.match(invite.url, /\/fr\/review\/cinvite\d{18}\.[\w-]{43}$/);
  assert.equal(readSignedToken("review", tokenOf(invite)), invite.id);
  assert.equal(invite.state, "active");
  assert.equal(invite.experience.names.fr.title, "Trajet des tests");

  const booked = await service.create(forTraveller({ bookingId: "booking", locale: "en" }));
  assert.equal(booked.experienceId, "booked-trip");
  assert.match(booked.url, /(?<!fr|es)\/review\//);
  await assert.rejects(service.create(forTraveller({ bookingId: "unknown" })), { status: 404 });
  await assert.rejects(service.create(forTraveller({ experienceId: "unknown" })), { status: 404 });
  assert.equal(createInviteSchema.safeParse({ recipient: "Test", locale: "fr" }).success, false, "neither a booking nor a trip");
});

test("opening a link does not use it", async () => {
  const { service, token } = await sent();
  for (let visit = 0; visit < 3; visit++) assert.equal((await service.open(token)).kind, "form");
});

test("a link works once, even when it is used twice at the same moment", async () => {
  const { service, token, invite } = await sent();
  const id = await service.openOrFail(token);
  const answers = await Promise.allSettled([service.submit(id, REVIEW), service.submit(id, REVIEW)]);
  assert.deepEqual(answers.map(({ status }) => status).sort(), ["fulfilled", "rejected"]);
  await assert.rejects(service.openOrFail(token), CLOSED);
  assert.equal((await service.list()).find(({ id: other }) => other === invite.id)?.state, "used");
});

test("a link closes after 60 days, but still withdraws the review written before", async () => {
  const { service, clock, token } = await sent();
  clock.now = new Date(clock.now.getTime() + 59.9 * DAY_MS);
  assert.equal((await service.open(token)).kind, "form");
  const { service: other, clock: otherClock, token: otherToken } = await sent();
  await other.submit(await other.openOrFail(otherToken), REVIEW);

  for (const time of [clock, otherClock]) time.now = new Date("2026-07-15T10:00:00Z");
  assert.deepEqual(await service.open(token), { kind: "closed" });
  await assert.rejects(service.submit(readSignedToken("review", token)!, REVIEW), CLOSED);
  assert.equal((await other.open(otherToken)).kind, "review");
  await other.withdraw(otherToken);
  assert.deepEqual(await other.open(otherToken), { kind: "closed" });
});

test("unknown, cancelled, used and withdrawn links all give the same answer", async () => {
  const { service, token, invite, rows } = await sent();
  await service.submit(await service.openOrFail(token), REVIEW);
  const opened = await service.open(token);
  assert.equal(opened.kind === "review" && opened.state, "PENDING");
  await service.withdraw(token);

  const cancelled = await service.create(forTraveller({ experienceId: "trip" }));
  await service.revoke(cancelled.id);
  const deleted = await service.create(forTraveller({ experienceId: "trip" }));
  await service.delete(deleted.id);
  assert.equal(rows.size, 2);

  const forged = `${invite.id}.${"A".repeat(43)}`;
  for (const closed of [token, tokenOf(cancelled), tokenOf(deleted), forged, signedToken("review", "cunknown000000000000000000"), "", "x"]) {
    assert.deepEqual(await service.open(closed), { kind: "closed" }, closed);
    await assert.rejects(service.openOrFail(closed), CLOSED);
    await assert.rejects(service.withdraw(closed), CLOSED);
  }
});

test("a new link cancels the former one, and a used link can be neither cancelled nor deleted", async () => {
  const { service, token, invite } = await sent();
  const renewed = await service.renew(invite.id);
  assert.notEqual(renewed.id, invite.id);
  assert.equal(renewed.recipient, invite.recipient);
  assert.deepEqual(await service.open(token), { kind: "closed" });

  await service.submit(await service.openOrFail(tokenOf(renewed)), REVIEW);
  await assert.rejects(service.revoke(renewed.id), { status: 409 });
  await assert.rejects(service.delete(renewed.id), { status: 409 });
  await assert.rejects(service.revoke("unknown"), { status: 404 });
});
