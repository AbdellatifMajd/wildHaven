import assert from "node:assert/strict";
import { test } from "node:test";
import { ALL } from "@/hooks/use-list-controls";
import type { TestimonialDTO } from "@/types/entities";
import { countStates, GENERAL, matchesFilters } from "./list-config";

const DAY = "2027-05-15T10:00:00.000Z";
const review = (changes: Partial<TestimonialDTO>) =>
  ({ status: "PENDING", rejectedAt: null, withdrawalRequestedAt: null, experienceId: "e1", ...changes }) as TestimonialDTO;

const TO_READ = review({});
const PUBLISHED = review({ status: "APPROVED", experienceId: null });
const REFUSED = review({ rejectedAt: DAY });
const WITHDRAWN = review({ rejectedAt: DAY, withdrawalRequestedAt: DAY });
const ALL_OF_THEM = [TO_READ, PUBLISHED, REFUSED, WITHDRAWN];

test("a refused or withdrawn review no longer waits for the team", () => {
  assert.deepEqual(countStates(ALL_OF_THEM), { PENDING: 1, APPROVED: 1, REFUSED: 1, WITHDRAWN: 1 });
  const waiting = ALL_OF_THEM.filter((item) => matchesFilters(item, { status: "PENDING", trip: ALL }));
  assert.deepEqual(waiting, [TO_READ]);
});

test("the reviews about no trip in particular have their own filter", () => {
  const about = (trip: string) => ALL_OF_THEM.filter((item) => matchesFilters(item, { status: ALL, trip }));
  assert.deepEqual(about(GENERAL), [PUBLISHED]);
  assert.deepEqual(about("e1"), [TO_READ, REFUSED, WITHDRAWN]);
  assert.deepEqual(about(ALL), ALL_OF_THEM);
});
