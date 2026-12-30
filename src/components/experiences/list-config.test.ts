import assert from "node:assert/strict";
import { test } from "node:test";
import type { ExperienceDTO } from "@/types/entities";
import { incompleteLocales, listed, needsOf, toRow } from "./list-config";

const DESCRIPTION = "Two days around the lake, with a night in a village house.";

const experience = (changes: object = {}) =>
  ({
    id: "ifni",
    title: "Lake Ifni",
    slug: "lake-ifni",
    type: "TOUR",
    days: 2,
    description: DESCRIPTION,
    itinerary: ["One", "Two"],
    images: ["/images/photos/ifni.jpg"],
    startPoint: "Imlil",
    translations: {},
    published: false,
    createdAt: "2026-05-01T00:00:00.000Z",
    ...changes,
  }) as unknown as ExperienceDTO;

const row = (changes?: object) => toRow(experience(changes), "fr");
const french = { title: "Lac d'Ifni", description: DESCRIPTION, itinerary: ["Un", "Deux"] };

test("the name is in the language of the person, otherwise in the first one that has it", () => {
  assert.equal(row({ translations: { fr: french } }).name, "Lac d'Ifni");
  assert.equal(row().name, "Lake Ifni");
});

test("a draft says what it lacks to be published", () => {
  assert.deepEqual(needsOf(row()), []);
  assert.deepEqual(needsOf(row({ images: [], description: "" })), ["description", "images"]);
  assert.deepEqual(needsOf(row({ description: "Short" })), ["shortDescription"]);
  assert.deepEqual(needsOf(row({ title: "Lac d'Ifni", translations: { nameFrom: "fr", fr: french } })), ["title"]);
});

test("the languages in which the page cannot be read whole", () => {
  assert.deepEqual(incompleteLocales(row()), ["fr", "es"]);
  assert.deepEqual(incompleteLocales(row({ translations: { fr: french } })), ["es"]);
  assert.deepEqual(incompleteLocales(row({ itinerary: ["One"], translations: { fr: french } })), ["en", "es"]);
});

test("what English lacks is said once for a draft, and still said for a page that is online", () => {
  const changes = { description: "", translations: { fr: french, es: french } };
  assert.deepEqual(incompleteLocales(row(changes)), []);
  assert.deepEqual(incompleteLocales(row({ ...changes, published: true })), ["en"]);
});

const all = { type: "all", state: "all", query: "" } as const;
const lake = row({ translations: { fr: french } });
const ride = row({ id: "ride", title: "Horse ride", type: "EXCURSION", days: 1, published: true, startPoint: "Ouirgane", createdAt: "2026-06-01T00:00:00.000Z" });
const names = (...[filters, sort]: [Partial<Parameters<typeof listed>[1]>, Parameters<typeof listed>[2]?]) =>
  listed([lake, ride], { ...all, ...filters }, sort ?? "website").map(({ name }) => name);

test("the search reads the names in every language and the meeting point, without accents nor capitals", () => {
  assert.deepEqual(names({ query: "LAKE" }), ["Lac d'Ifni"]);
  assert.deepEqual(names({ query: "ouirgané" }), ["Horse ride"]);
  assert.deepEqual(names({ query: "nothing" }), []);
});

test("type, state and order", () => {
  assert.deepEqual(names({ type: "EXCURSION" }), ["Horse ride"]);
  assert.deepEqual(names({ state: "draft" }), ["Lac d'Ifni"]);
  assert.deepEqual(names({}), ["Lac d'Ifni", "Horse ride"]);
  assert.deepEqual(names({}, "recent"), ["Horse ride", "Lac d'Ifni"]);
  assert.deepEqual(names({}, "name"), ["Horse ride", "Lac d'Ifni"]);
});
