import assert from "node:assert/strict";
import { test } from "node:test";
import { localizeName } from "./place";

const place = { id: "1", slug: "azzaden-valley", name: "Azzaden valley" };

test("a destination is named in the language of the page, or in English and marked so", () => {
  const translated = { ...place, translations: { fr: { name: " Vallée d'Azzaden " }, es: { name: "" } } };
  assert.deepEqual(localizeName(translated, "fr"), { ...place, name: "Vallée d'Azzaden", english: [] });
  assert.deepEqual(localizeName(translated, "es"), { ...place, english: ["name"] });
  assert.deepEqual(localizeName(translated, "en"), { ...place, english: [] });
  assert.deepEqual(localizeName(place, "fr"), { ...place, english: ["name"] });
});
