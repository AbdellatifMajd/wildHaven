import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewStart, toReview } from "./review";

const row = {
  id: "r1",
  authorName: "A traveller",
  country: null,
  rating: 4,
  content: "Text",
  locale: "de",
  origin: null,
  photos: null,
  experienceId: null,
  createdAt: "2026-01-02T00:00:00.000Z",
};

test("a review without country, photos or known language has none, never a guess", () => {
  const review = toReview(row);
  assert.equal(review.country, "");
  assert.equal(review.locale, null);
  assert.equal(review.origin, null);
  assert.deepEqual(review.photos, []);
});

test("a short review is shown whole, with its paragraphs", () => {
  const text = "Two lovely days.\n\nThe tea on the terrace!";
  assert.equal(reviewStart(text), text);
});

test("a long review stops after a whole sentence, and the cut can be seen", () => {
  const sentence = "We walked from one village to the next with our guide. ";
  const start = reviewStart(sentence.repeat(20));
  assert.ok(start.length <= 330);
  assert.ok(start.endsWith("our guide. […]"));
  assert.ok(reviewStart("word ".repeat(200)).endsWith("word…"));
});
