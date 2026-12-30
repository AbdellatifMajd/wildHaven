import assert from "node:assert/strict";
import { test } from "node:test";
import { EXPERIENCE_TEXTS, type ExperienceTexts } from "@/modules/experiences/experience.texts";
import type { MapStop } from "@/modules/experiences/map.schema";
import { emptyTexts } from "@/modules/shared/text-fields";
import { followEnds, formerEnds } from "./ends";

const stop = (id: string, fr?: string): MapStop => ({
  id, role: "stop", day: 1, name: id, verified: false, ...(fr && { translations: { fr: { name: fr } } }),
});
const texts = (changes: Partial<ExperienceTexts> = {}): ExperienceTexts => ({ ...emptyTexts(EXPERIENCE_TEXTS), ...changes });
const ends = ({ startPoint, endPoint }: ExperienceTexts) => [startPoint, endPoint];
const [imlil, aremd, lake] = [stop("Imlil"), stop("Aremd"), stop("Lake Ifni", "Lac Ifni")];

test("empty meeting points take the names of the first and last places, and follow them", () => {
  const first = followEnds(texts(), "fr", [], [imlil]);
  assert.deepEqual(ends(first), ["Imlil", ""]);
  const second = followEnds(first, "fr", [imlil], [imlil, lake]);
  assert.deepEqual(ends(second), ["Imlil", "Lac Ifni"]);
  assert.deepEqual(ends(followEnds(second, "fr", [imlil, lake], [aremd, lake, imlil])), ["Aremd", "Imlil"]);
  assert.deepEqual(ends(followEnds(second, "fr", [imlil, lake], [])), ["", ""]);
});

test("what somebody wrote stays", () => {
  const written = texts({ startPoint: "Imlil, devant le café" });
  assert.deepEqual(ends(followEnds(written, "fr", [imlil], [aremd, lake])), ["Imlil, devant le café", "Lac Ifni"]);
});

test("undoing gives back an empty meeting point, but keeps what was written since", () => {
  const empty = texts();
  const followed = followEnds(empty, "fr", [], [imlil, lake]);
  assert.deepEqual(ends(formerEnds(followed, empty, followed)), ["", ""]);
  assert.deepEqual(ends(formerEnds({ ...followed, startPoint: "Imlil, 8 h" }, empty, followed)), ["Imlil, 8 h", ""]);
  assert.equal(formerEnds(followed, followed, followed), followed);
});

test("a meeting point erased on purpose stays empty as long as the ends do not change", () => {
  const erased = texts({ endPoint: "Lac Ifni" });
  assert.equal(followEnds(erased, "fr", [imlil, lake], [imlil, aremd, lake]), erased);
});
