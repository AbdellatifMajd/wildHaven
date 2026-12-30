import assert from "node:assert/strict";
import { test } from "node:test";
import {
  bookPath,
  cutSentence,
  firstSentence,
  joinNames,
  longDate,
  namedLength,
  namedPhotos,
  tripCounts,
  tripDetails,
  tripSteps,
} from "./format";
import { getDictionary } from "./i18n";

test("a card shows the first sentence, cut at the end of a part when it is a very long one", () => {
  assert.equal(firstSentence("Two days to the summit of Toubkal, 4,167 m. You sleep at the refuge."), "Two days to the summit of Toubkal, 4,167 m.");
  assert.equal(firstSentence("A line without a full stop\nAnother one"), "A line without a full stop");
  assert.equal(firstSentence(""), "");
  const long = "Une semaine tranquille à Ouirgane, à la rencontre des villages berbères, avec les noyers et les oliviers, et le rythme des travaux";
  assert.equal(firstSentence(long, 120), "Une semaine tranquille à Ouirgane, à la rencontre des villages berbères, avec les noyers et les oliviers…");
});

test("without any part to stop at, the last word says something", () => {
  const text = "Nous marchons à travers les villages berbères et les champs en terrasses";
  assert.equal(cutSentence(text, 56), "Nous marchons à travers les villages berbères…");
  assert.equal(cutSentence(text, 62), "Nous marchons à travers les villages berbères…");
  assert.equal(cutSentence("We climb with a local guide to the summit of Toubkal at 4,167 m of altitude", 66), "We climb with a local guide to the summit of Toubkal at 4,167 m…");
  assert.equal(cutSentence("x".repeat(80), 40), `${"x".repeat(39)}…`);
});

test("the lines of a one-day trip are steps, with an optional title", () => {
  const itinerary = ["Morning departure: we travel by car.\nA line without a title, at 9:00."];
  assert.deepEqual(tripSteps({ days: 1, itinerary }), [
    { title: "Morning departure", text: "we travel by car." },
    { title: "", text: "A line without a title, at 9:00." },
  ]);
  assert.deepEqual(tripSteps({ days: 1, itinerary: ["Départ le matin : en voiture."] }), [
    { title: "Départ le matin", text: "en voiture." },
  ]);
  assert.deepEqual(tripSteps({ days: 1, itinerary: ["8:30 departure: we meet at your hotel."] }), [
    { title: "8:30 departure", text: "we meet at your hotel." },
  ]);
});

test("a longer trip has days, not steps", () => assert.deepEqual(tripSteps({ days: 2, itinerary: ["One", "Two"] }), []));

test("sections are separated by empty lines and begin with their title", () => {
  assert.deepEqual(tripDetails("Who can join?\nBeginners\nCouples\n\nSafety\nHelmets on.\n\nTitle alone"), [
    { title: "Who can join?", text: "Beginners\nCouples" },
    { title: "Safety", text: "Helmets on." },
  ]);
});

test("the length of a trip is its days, or the names of its first options", () => {
  const dict = getDictionary("en");
  assert.equal(namedLength(dict, { days: 4, formulaLabels: [] }), "4 days");
  assert.equal(namedLength(dict, { days: 1, formulaLabels: ["1-hour ride", "2-hour ride"] }), "1-hour ride, 2-hour ride");
  assert.equal(namedLength(dict, { days: 1, formulaLabels: ["1 hour", "2 hours", "Half-day", "Full day"] }), "1 hour, 2 hours, Half-day…");
});

test("the booking link carries the trip and its option, in the page's language", () => {
  assert.equal(bookPath("fr", "horse-riding", 2), "/fr/book?trip=horse-riding&formula=2");
  assert.equal(bookPath("en", "horse-riding"), "/book?trip=horse-riding");
});

test("a list of names reads like a sentence in each language", () => {
  assert.equal(joinNames(["Imlil", "Ouirgane", "Azzaden"], "en"), "Imlil, Ouirgane and Azzaden");
  assert.equal(joinNames(["Imlil", "Ouirgane"], "fr"), "Imlil et Ouirgane");
  assert.equal(joinNames([], "es"), "");
});

test("a date is the one of the business, and the first day of a month has its French name", () => {
  assert.equal(longDate("2026-10-01T09:00:00.000Z", "en"), "1 October 2026");
  assert.equal(longDate("2026-10-01T09:00:00.000Z", "fr"), "1er octobre 2026");
  assert.equal(longDate("2026-10-10T09:00:00.000Z", "fr"), "10 octobre 2026");
  assert.equal(longDate("2026-06-30T23:30:00.000Z", "es"), "1 de julio de 2026");
});

test("a destination says how many treks and excursions go there, and nothing without any", () => {
  const trek = { kind: "trek" as const };
  const excursion = { kind: "excursion" as const };
  assert.equal(tripCounts([trek, excursion, trek], "en"), "2 treks · 1 excursion");
  assert.equal(tripCounts([excursion, excursion], "es"), "2 excursiones");
  assert.equal(tripCounts([], "fr"), "");
});

test("a photo without a description takes the name of the page and its number", () => {
  const photo = { src: "/a.jpg", alt: "", position: "50% 50%" };
  const alts = namedPhotos([photo, { ...photo, alt: "Its own words" }, photo], "Imlil", getDictionary("en")).map(({ alt }) => alt);
  assert.deepEqual(alts, ["Imlil", "Its own words", "Imlil: photo 3 of 3"]);
});
