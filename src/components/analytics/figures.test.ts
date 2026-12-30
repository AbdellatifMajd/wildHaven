import assert from "node:assert/strict";
import { test } from "node:test";
import { lastDays } from "@/modules/analytics/days";
import { graduations, labelled, toColumns } from "./figures";

const daysOf = (count: number, visitors: (index: number) => number | null) =>
  lastDays("2026-05-14", count).map((day, index) => ({ day, visitors: visitors(index), whatsapp: 0, requests: 1 }));

test("a column is a day, or a week when there are many", () => {
  assert.equal(toColumns(daysOf(30, () => 1)).length, 30);
  const weeks = toColumns(daysOf(90, () => 1));
  assert.equal(weeks.length, 13);
  assert.deepEqual([weeks[0].days, weeks[0].visitors], [6, 6]);
  assert.deepEqual([weeks[12].from, weeks[12].to, weeks[12].requests], ["2026-05-08", "2026-05-14", 7]);
});

test("a week keeps what was measured, and is unknown when nothing was", () => {
  const weeks = toColumns(daysOf(90, (index) => (index < 86 ? null : 2)));
  assert.equal(weeks[11].visitors, null);
  assert.equal(weeks[12].visitors, 8);
});

test("the axis has whole and round graduations", () => {
  assert.deepEqual(graduations(0), [0, 1]);
  assert.deepEqual(graduations(3), [0, 1, 2, 3]);
  assert.deepEqual(graduations(7), [0, 2, 4, 6, 8]);
  assert.deepEqual(graduations(18), [0, 5, 10, 15, 20]);
  assert.deepEqual(graduations(130), [0, 50, 100, 150]);
  assert.deepEqual(graduations(2300), [0, 1000, 2000, 3000]);
});

test("about four columns carry a date, today first", () => {
  assert.deepEqual(labelled(7), [6, 4, 2, 0]);
  assert.deepEqual(labelled(30), [29, 21, 13, 5]);
  assert.deepEqual(labelled(13), [12, 8, 4, 0]);
});
