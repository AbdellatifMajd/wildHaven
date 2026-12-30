import assert from "node:assert/strict";
import { test } from "node:test";
import { namesOf } from "@/modules/shared/names";
import { buildReport, type Figures } from "./report";

const TODAY = "2026-05-14";

const report = (figures: Partial<Figures>) =>
  buildReport({
    period: 7,
    today: TODAY,
    since: "2026-01-01",
    byDay: [],
    requests: [],
    bySubject: [],
    byCountry: [],
    names: { experiences: [], destinations: [], guides: [] },
    ...figures,
  });

test("a day before the first measure is unknown, not zero", () => {
  const { days, totals, previous } = report({
    since: "2026-05-13",
    byDay: [
      { day: "2026-05-13", event: "visit", count: 4 },
      { day: TODAY, event: "visit", count: 6 },
      { day: TODAY, event: "click_whatsapp", count: 1 },
    ],
    // The requests were already in the database.
    requests: [{ day: "2026-05-08", experienceId: "a" }, { day: "2026-05-03", experienceId: "a" }],
  });
  assert.equal(days.length, 7);
  assert.deepEqual(days[0], { day: "2026-05-08", visitors: null, whatsapp: null, requests: 1 });
  assert.deepEqual(days[5], { day: "2026-05-13", visitors: 4, whatsapp: 0, requests: 0 });
  assert.deepEqual(totals, { visitors: 10, whatsapp: 1, begun: 0, requests: 1 });
  assert.deepEqual(previous, { visitors: null, whatsapp: null, requests: 1 });
});

test("the comparison is with as many days, just before", () => {
  const { totals, previous } = report({
    since: "2026-05-01",
    byDay: [
      { day: "2026-05-08", event: "visit", count: 3 },
      { day: "2026-05-07", event: "visit", count: 5 },
      { day: "2026-05-01", event: "visit", count: 2 },
    ],
  });
  assert.equal(totals.visitors, 3);
  assert.equal(previous.visitors, 7);
});

test("the pages with a figure, the most viewed first", () => {
  const page = (id: string, title: string) => ({ id, names: namesOf({ title, translations: null }) });
  const [atlas, berber] = [page("a", "Atlas"), page("b", "Berber")];
  const { experiences } = report({
    names: { experiences: [atlas, berber, page("c", "Coast")], destinations: [], guides: [] },
    bySubject: [
      { subject: "a", event: "view_experience", count: 2 },
      { subject: "b", event: "view_experience", count: 9 },
      { subject: "b", event: "click_whatsapp", count: 1 },
    ],
    requests: [{ day: TODAY, experienceId: "a" }, { day: "2026-05-01", experienceId: "c" }],
  });
  assert.deepEqual(experiences, [
    { ...berber, views: 9, whatsapp: 1, requests: 0 },
    { ...atlas, views: 2, whatsapp: 0, requests: 1 },
  ]);
});

test("a country with few visitors is grouped with the others", () => {
  const { countries } = report({
    byCountry: [{ country: "ES", count: 12 }, { country: "NO", count: 1 }, { country: "", count: 3 }, { country: "FR", count: 30 }],
  });
  assert.deepEqual(countries, [{ code: "FR", visitors: 30 }, { code: "ES", visitors: 12 }, { code: "", visitors: 4 }]);
});
