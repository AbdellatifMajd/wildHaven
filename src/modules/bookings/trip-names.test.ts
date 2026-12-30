import assert from "node:assert/strict";
import { test } from "node:test";
import { tripNames } from "./trip-names";

const RIDE = {
  title: "Horse Riding in Ouirgane",
  formulas: ["1-hour ride", "2-hour ride"],
  translations: {
    fr: { title: "Balade à cheval à Ouirgane", formulas: ["Balade d'une heure", "Balade de deux heures"] },
    es: { formulas: ["Paseo de una hora"], description: "Un paseo." },
  },
};

test("the trip and its option are named in the language of the visitor", () => {
  assert.deepEqual(tripNames(RIDE, "2-hour ride").fr, {
    title: "Balade à cheval à Ouirgane",
    formula: "Balade de deux heures",
  });
});

test("what is not translated stays in English, as on the site", () => {
  assert.deepEqual(tripNames(RIDE, "2-hour ride").es, { title: "Horse Riding in Ouirgane", formula: "2-hour ride" });
  assert.deepEqual(tripNames({ ...RIDE, translations: null }, null).fr, { title: "Horse Riding in Ouirgane", formula: null });
});

test("an option that no longer exists keeps the words of the request; unreadable translations are ignored", () => {
  assert.equal(tripNames(RIDE, "Sunset ride").fr.formula, "Sunset ride");
  assert.equal(tripNames({ ...RIDE, translations: { fr: { title: 12 } } }, null).fr.title, "Horse Riding in Ouirgane");
});
