import assert from "node:assert/strict";
import { test } from "node:test";
import { namesIn, newNames } from "./names";

const found = (source: string, target: string, isEnglish = false) =>
  newNames(target, isEnglish, namesIn(source)).map(({ start, end }) => target.slice(start, end));

const SOURCE = "Walk from Imlil to Aremd, below Mount Toubkal, then to Ouarzazate and Marrakech.";

test("a place that the source does not name is reported with its whole name", () => {
  assert.deepEqual(found(SOURCE, "De Imlil à Tacheddirt, puis la kasbah Telouet et le col du Tizi n'Tichka."), ["Tacheddirt", "Telouet", "Tizi n'Tichka"]);
  assert.deepEqual(found(SOURCE, "Vue sur le massif du M'Goun."), ["M'Goun"]);
  assert.deepEqual(found(SOURCE, "Una noche con la familia de Hassan Amzil."), ["Hassan Amzil"]);
});

test("the same place in another spelling or another language is known", () => {
  assert.deepEqual(found(SOURCE, "D'Imlil à Aroumd, sous le mont Toubkal, puis Ouarzazate et Marrakech."), []);
  assert.deepEqual(found(SOURCE, "De Imlil a Aremd, bajo el monte Tubkal, luego Uarzazat y Marrakesh."), []);
  assert.deepEqual(found("Les souks de Fès et l'Afrique du Nord", "The souks of Fez and North Africa", true), []);
});

test("the Atlas, Morocco and the name of the business are always known", () => {
  assert.deepEqual(found("", "Une marche dans le Haut Atlas, au Maroc, avec Wild Haven."), []);
  assert.deepEqual(found("", "A walk in the High Atlas Mountains of Morocco with Wild Haven.", true), []);
});

test("at the start of a sentence, only a known place is a name", () => {
  assert.deepEqual(found(SOURCE, "Départ matinal. Montée au col.\nTelouet se découvre à pied.\n• Mirleft et ses plages"), ["Telouet", "Mirleft"]);
});

test("the capitals of an English title say nothing", () => {
  assert.deepEqual(found(SOURCE, "Three Quiet Days Among the Olive Groves", true), []);
  assert.deepEqual(found(SOURCE, "Three Quiet Days Around Telouet", true), ["Telouet"]);
  assert.deepEqual(found(SOURCE, "A quiet walk with Hassan", true), ["Hassan"]);
});

test("positions stay right on every line", () => {
  assert.deepEqual(found(SOURCE, "Premier jour\nMarche vers Asni\nDernier jour\nRetour par Ourika"), ["Asni", "Ourika"]);
});
