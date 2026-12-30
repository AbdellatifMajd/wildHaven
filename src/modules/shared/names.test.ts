import { test } from "node:test";
import assert from "node:assert/strict";
import { namesOf } from "./names";

test("a page is named in each language, and as in its main column where it is not translated", () => {
  assert.deepEqual(namesOf({ title: "Test trip", translations: { fr: { title: " Voyage d'essai " } } }), {
    en: "Test trip",
    fr: "Voyage d'essai",
    es: "Test trip",
  });
  assert.deepEqual(namesOf({ name: "Test valley", translations: { es: { name: "Valle de prueba" }, fr: { name: " " } } }), {
    en: "Test valley",
    fr: "Test valley",
    es: "Valle de prueba",
  });
});

test("translations that cannot be read change nothing", () => {
  const own = { en: "Test trip", fr: "Test trip", es: "Test trip" };
  for (const translations of [null, undefined, "text", 12, [], { fr: null }, { fr: "text" }, { fr: { title: 12 } }]) {
    assert.deepEqual(namesOf({ title: "Test trip", translations }), own);
  }
});
