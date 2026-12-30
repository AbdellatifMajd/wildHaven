import assert from "node:assert/strict";
import { test } from "node:test";
import type { AnalyticsRepository } from "./analytics.repository";
import { AnalyticsService } from "./analytics.service";
import { dayOf } from "./days";

const MONDAY = new Date("2026-05-04T10:00:00Z");
const TUESDAY = new Date("2026-05-05T10:00:00Z");
const NOOR = { ip: "192.0.2.1", agent: "Safari" };
const LUIS = { ip: "192.0.2.2", agent: "Chrome" };

/** What the database holds: codes "day hash", totals "day event subject country". */
function setUp({ seen = 0 } = {}) {
  const codes = new Set<string>();
  const totals = new Map<string, number>();
  const deleted: string[] = [];
  let salts = 0;
  const repository: Partial<AnalyticsRepository> = {
    saltOf: async () => `salt ${(salts += 1)}`,
    seenCount: async () => seen,
    async addSeen(day, hash) {
      const code = `${day} ${hash}`;
      return !codes.has(code) && !!codes.add(code);
    },
    async add(day, { event, subject, country }) {
      const key = [day, event, subject, country].filter(Boolean).join(" ");
      totals.set(key, (totals.get(key) ?? 0) + 1);
    },
    async deleteBefore(day) {
      deleted.push(day);
      for (const code of codes) if (code < day) codes.delete(code);
    },
  };
  const pages: Record<string, string> = { "experience toubkal": "exp1", "guide packing": "guide1" };
  const service = new AnalyticsService(repository as AnalyticsRepository, async (kind, slug) => pages[`${kind} ${slug}`] ?? null);
  return { service, codes, totals, deleted };
}

test("a page counts once a day for the same visitor, whatever its language", async () => {
  const { service, totals } = setUp();
  await service.record({ type: "view", path: "/treks/toubkal", zone: "Europe/Madrid" }, LUIS, MONDAY);
  await service.record({ type: "view", path: "/es/treks/toubkal", zone: "Europe/Madrid" }, LUIS, MONDAY);
  await service.record({ type: "view", path: "/treks/toubkal", zone: "Europe/Paris" }, NOOR, MONDAY);
  assert.deepEqual(Object.fromEntries(totals), {
    "2026-05-04 visit ES": 1,
    "2026-05-04 visit FR": 1,
    // Never with a country: it could point at somebody.
    "2026-05-04 view_experience exp1": 2,
  });
});

test("a page that is not published counts as a visit of the site only", async () => {
  const { service, totals } = setUp();
  await service.record({ type: "view", path: "/treks/unknown", zone: "Etc/UTC" }, NOOR, MONDAY);
  await service.record({ type: "view", path: "/fr/travel-guides/packing" }, NOOR, MONDAY);
  assert.deepEqual(Object.fromEntries(totals), { "2026-05-04 visit": 1, "2026-05-04 view_travel_guide guide1": 1 });
});

test("a WhatsApp click or a begun booking belongs to the experience of the page", async () => {
  const { service, totals } = setUp();
  await service.record({ type: "whatsapp", path: "/fr/treks/toubkal" }, NOOR, MONDAY);
  await service.record({ type: "whatsapp", path: "/fr/treks/toubkal" }, NOOR, MONDAY);
  await service.record({ type: "whatsapp", path: "/" }, NOOR, MONDAY);
  await service.record({ type: "booking", path: "/book", trip: "toubkal" }, NOOR, MONDAY);
  assert.deepEqual(Object.fromEntries(totals), {
    "2026-05-04 click_whatsapp exp1": 1,
    "2026-05-04 click_whatsapp": 1,
    "2026-05-04 begin_booking exp1": 1,
  });
});

test("nothing links two days: the codes and the key of the day before are deleted", async () => {
  const { service, codes, totals, deleted } = setUp();
  await service.record({ type: "view", path: "/" }, NOOR, MONDAY);
  const [monday] = codes;
  await service.record({ type: "view", path: "/" }, NOOR, TUESDAY);
  const [tuesday] = codes;
  assert.equal(codes.size, 1);
  assert.notEqual(monday.split(" ")[1], tuesday.split(" ")[1]);
  assert.deepEqual(deleted, ["2026-05-04", "2026-05-05"]);
  assert.deepEqual([...totals.values()], [1, 1]);
});

test("a flood of false visits stops counting", async () => {
  const { service, totals } = setUp({ seen: 50_000 });
  await service.record({ type: "view", path: "/" }, NOOR, MONDAY);
  assert.equal(totals.size, 0);
});

test("a database that comes back counts again", async () => {
  const { service, totals } = setUp();
  const repository = service["repository"];
  const { saltOf } = repository;
  repository.saltOf = () => Promise.reject(new Error("no database"));
  await assert.rejects(service.record({ type: "view", path: "/" }, NOOR, MONDAY));
  repository.saltOf = saltOf;
  await service.record({ type: "view", path: "/" }, NOOR, MONDAY);
  assert.equal(totals.size, 1);
});

test("a day is a day of Morocco", () => {
  assert.equal(dayOf(new Date("2026-07-01T23:30:00Z")), "2026-07-02");
});
