import assert from "node:assert/strict";
import { test } from "node:test";
import { bookPath, tripDetails, tripSteps } from "./format";

test("the lines of a one-day trip are steps, with an optional title", () => {
  const itinerary = ["Morning departure: we travel by car.\nA line without a title, at 9:00."];
  assert.deepEqual(tripSteps({ days: 1, itinerary }), [
    { title: "Morning departure", text: "we travel by car." },
    { title: "", text: "A line without a title, at 9:00." },
  ]);
  assert.deepEqual(tripSteps({ days: 1, itinerary: ["Départ le matin : en voiture."] }), [
    { title: "Départ le matin", text: "en voiture." },
  ]);
});

test("a longer trip has days, not steps", () => assert.deepEqual(tripSteps({ days: 2, itinerary: ["One", "Two"] }), []));

test("sections are separated by empty lines and begin with their title", () => {
  assert.deepEqual(tripDetails("Who can join?\nBeginners\nCouples\n\nSafety\nHelmets on.\n\nTitle alone"), [
    { title: "Who can join?", text: "Beginners\nCouples" },
    { title: "Safety", text: "Helmets on." },
  ]);
});

test("the booking link carries the trip and its option, in the page's language", () => {
  assert.equal(bookPath("fr", "horse-riding", 2), "/fr/book?trip=horse-riding&formula=2");
  assert.equal(bookPath("en", "horse-riding"), "/book?trip=horse-riding");
});
