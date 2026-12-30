import assert from "node:assert/strict";
import { test } from "node:test";
import { frenchDate, frenchSpacing, typeset, unitSpacing } from "./typography";

const visible = (text: string) => text.replaceAll("\u00A0", "_");

test("French punctuation, numbers and units stay together", () => {
  assert.equal(visible(frenchSpacing("Quel trek ? « Toubkal » : 4 167 m, 30 % en 2 jours !")), "Quel trek_? «_Toubkal_»_: 4_167_m, 30_% en 2_jours_!");
  assert.equal(visible(frenchSpacing("Départ à 8 h 30, retour à 17 h")), "Départ à 8_h_30, retour à 17_h");
});

test("in every language a number keeps the symbol of its unit", () => {
  assert.equal(visible(unitSpacing("Toubkal, 4,167 m, is 60 km away: 9 h 30 min, 2 mules, 3 meals")), "Toubkal, 4,167_m, is 60_km away: 9_h 30_min, 2 mules, 3 meals");
  assert.deepEqual(typeset(["4167 m", { text: "60 km" }], unitSpacing).map((item) => visible(JSON.stringify(item))), ['"4167_m"', '{"text":"60_km"}']);
});

test("only the first day of a month is an ordinal", () => {
  assert.equal(frenchDate("samedi 1 mai 2027"), "samedi 1er mai 2027");
  assert.equal(frenchDate("1 octobre 2026"), "1er octobre 2026");
  assert.equal(frenchDate("lundi 21 juin 2027"), "lundi 21 juin 2027");
});

test("addresses, times and words are left alone", () => {
  const text = "https://wildhaven.ma/fr/treks?x=1 à 8:30, 5 marcheurs, 3 mules";
  assert.equal(frenchSpacing(text), text);
});

test("a whole dictionary is typeset, functions included", () => {
  const dict = typeset({ title: "Prêt ?", days: (n: number) => `${n} jours`, levels: ["", "Facile !"] });
  assert.equal(visible(dict.title), "Prêt_?");
  assert.equal(visible(dict.days(3)), "3_jours");
  assert.equal(visible(dict.levels[1]), "Facile_!");
});
