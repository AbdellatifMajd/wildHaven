import assert from "node:assert/strict";
import { test } from "node:test";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { fold } from "../readable";
import { dayFigures, findFigures, isKnownFigure } from "./figures";

const figuresOf = (locale: ContentLocale, text: string) => findFigures(fold(text), locale);

/** What the text says with a figure that the source does not contain. */
function newIn(source: [ContentLocale, string], target: [ContentLocale, string], days = 0) {
  const known = [...figuresOf(...source), ...dayFigures(days)];
  return figuresOf(...target)
    .filter((figure) => !isKnownFigure(figure, known))
    .map(({ start, end }) => target[1].slice(start, end));
}

const read = (locale: ContentLocale, text: string) =>
  figuresOf(locale, text).map(({ values, unit }) => [values[0] * (unit?.factor ?? 1), unit?.kind ?? null]);

test("an altitude is the same however it is written", () => {
  const source: [ContentLocale, string] = ["en", "The summit stands at 4,167 m."];
  for (const target of [
    ["fr", "Le sommet culmine à 4 167 m."],
    ["fr", "Le sommet culmine à 4\u202f167\u00a0mètres."],
    ["fr", "Le sommet culmine à 4167 m."],
    ["es", "La cumbre se alza a 4.167 metros."],
    ["es", "La cumbre se alza a 4167 msnm."],
    ["en", "The summit stands at 4.167 km."],
    ["en", "The summit stands at 13,671 ft."],
  ] satisfies [ContentLocale, string][]) {
    assert.deepEqual(newIn(source, target), [], target[1]);
  }
});

test("an altitude that changed is reported with its unit", () => {
  assert.deepEqual(newIn(["en", "The summit stands at 4,167 m."], ["fr", "Le sommet culmine à 4 165 m."]), ["4 165 m"]);
  assert.deepEqual(newIn(["en", "The summit stands at 4,167 m."], ["fr", "Un sommet à plus de 4 000 mètres."]), ["4 000 mètres"]);
  assert.deepEqual(newIn(["fr", "Le refuge est à 3 207 m."], ["en", "The refuge stands at 3,702 m."]), ["3,702 m"]);
});

test("a number in words is the same as in figures, in the three languages", () => {
  const source: [ContentLocale, string] = ["en", "A 4-day trek with 3 nights and 12 hours of walking."];
  assert.deepEqual(newIn(source, ["fr", "Un trek de quatre jours, trois nuits et douze heures de marche."]), []);
  assert.deepEqual(newIn(source, ["es", "Un trekking de cuatro días, tres noches y doce horas de marcha."]), []);
  assert.deepEqual(newIn(source, ["en", "Four days, three nights and twelve hours of walking."]), []);
  assert.deepEqual(newIn(source, ["fr", "Un trek de cinq jours et deux nuits."]), ["cinq jours", "deux nuits"]);
});

test("compound numbers are read as one", () => {
  assert.deepEqual(read("fr", "quatre-vingt-dix-sept"), [[97, null]]);
  assert.deepEqual(read("fr", "soixante et onze, quatre-vingts, deux cent cinquante"), [[71, null], [80, null], [250, null]]);
  assert.deepEqual(read("fr", "mille deux cents mètres"), [[1200, "length"]]);
  assert.deepEqual(read("fr", "vingt et un jours"), [[21, "days"]]);
  assert.deepEqual(read("en", "one hundred and fifty people"), [[150, "people"]]);
  assert.deepEqual(read("en", "four thousand one hundred and sixty-seven metres"), [[4167, "length"]]);
  assert.deepEqual(read("es", "treinta y cinco kilómetros"), [[35, "length"]].map(([value, kind]) => [Number(value) * 1000, kind]));
  assert.deepEqual(read("es", "dos mil doscientos metros"), [[2200, "length"]]);
});

test("two numbers side by side stay apart", () => {
  assert.deepEqual(read("en", "two three-hour walks"), [[2, null], [3, "hours"]]);
  assert.deepEqual(read("fr", "les deux trois heures"), [[2, null], [3, "hours"]]);
});

test("a range shares its unit", () => {
  const source: [ContentLocale, string] = ["en", "Walking time: 5–6 hours. Days 2 to 4. Price: €40-50."];
  assert.deepEqual(newIn(source, ["fr", "Cinq à six heures de marche"]), []);
  assert.deepEqual(newIn(source, ["fr", "Entre 5 et 6 h de marche"]), []);
  assert.deepEqual(newIn(source, ["es", "De cinco a seis horas de marcha"]), []);
  assert.deepEqual(newIn(source, ["fr", "Entre 5 et 7 h de marche"]), ["7 h"]);
  assert.deepEqual(newIn(source, ["fr", "de 40 à 50 euros"]), []);
  assert.deepEqual(read("en", "days 2 to 4"), [[2, "days"], [4, "days"]]);
});

test("a duration is the same in hours, minutes, halves and quarters", () => {
  const source: [ContentLocale, string] = ["en", "The drive takes an hour and a half, then a half-day walk and 45 minutes of rest."];
  assert.deepEqual(newIn(source, ["fr", "1 h 30 de route, une demi-journée de marche et trois quarts d'heure de repos"]), []);
  assert.deepEqual(newIn(source, ["fr", "90 minutes de route"]), []);
  assert.deepEqual(newIn(source, ["es", "Una hora y media de carretera, media jornada de marcha y 45 min de descanso"]), []);
  assert.deepEqual(newIn(source, ["fr", "Deux heures et demie de route"]), ["Deux heures et demie"]);
  assert.deepEqual(newIn(source, ["fr", "Une heure de route"]), ["Une heure"]);
});

test("an hour of the day is the same in every form", () => {
  const source: [ContentLocale, string] = ["en", "Departure at 8:30 am, back at 5 pm."];
  assert.deepEqual(newIn(source, ["fr", "Départ à 8 h 30, retour à 17 h"]), []);
  assert.deepEqual(newIn(source, ["fr", "Départ à 8h30, retour à 17:00"]), []);
  assert.deepEqual(newIn(source, ["es", "Salida a las 8:30, regreso a las 17.00 h"]), []);
  assert.deepEqual(newIn(source, ["fr", "Départ à 9 h"]), ["9 h"]);
});

test("a number without a unit is not known because of a duration", () => {
  const source: [ContentLocale, string] = ["en", "Duration: 3 days. Two passes."];
  assert.deepEqual(newIn(source, ["fr", "Trois vallées et deux cols"]), ["Trois"]);
  assert.deepEqual(newIn(source, ["fr", "Trois jours et deux cols"]), []);
});

test("the days of the trip may be named, never counted", () => {
  const source: [ContentLocale, string] = ["en", "From Imlil to Imlil."];
  assert.deepEqual(newIn(source, ["fr", "Le 3e jour, puis J4 et le deuxième jour. Jour 1 : départ."], 4), []);
  assert.deepEqual(newIn(source, ["en", "On day 4, then the third day"], 4), []);
  assert.deepEqual(newIn(source, ["fr", "Le 5e jour et le jour 6"], 4), ["5e jour", "jour 6"]);
  assert.deepEqual(newIn(source, ["fr", "Trois jours de marche"], 4), ["Trois jours"]);
  assert.deepEqual(newIn(["en", "Day 3: Imlil"], ["fr", "Trois jours à Imlil"]), ["Trois jours"]);
});

test("a price needs the same currency", () => {
  const source: [ContentLocale, string] = ["en", "From €390 per person."];
  assert.deepEqual(newIn(source, ["fr", "À partir de 390 € par personne"]), []);
  assert.deepEqual(newIn(source, ["es", "Desde 390 euros por persona"]), []);
  assert.deepEqual(newIn(source, ["fr", "À partir de 390 dirhams"]), ["390 dirhams"]);
  assert.deepEqual(newIn(source, ["fr", "À partir de 350 €"]), ["350 €"]);
});

test("a century is the same in roman figures", () => {
  const source: [ContentLocale, string] = ["en", "A mosque of the 12th century."];
  assert.deepEqual(newIn(source, ["fr", "Une mosquée du XIIe siècle"]), []);
  assert.deepEqual(newIn(source, ["es", "Una mezquita del siglo XII"]), []);
  assert.deepEqual(newIn(source, ["fr", "Une mosquée du XIe siècle"]), ["XIe siècle"]);
});

test("articles and words that only look like numbers are left alone", () => {
  const source: [ContentLocale, string] = ["en", "A walk in the valley."];
  assert.deepEqual(newIn(source, ["fr", "Une nuit en refuge, un guide, une journée, un minibus neuf, un 4x4."]), []);
  assert.deepEqual(newIn(source, ["en", "A day with a guide, one of the finest walks, a night in the refuge."]), []);
  assert.deepEqual(newIn(source, ["es", "Un día con un guía, una noche en el refugio."]), []);
  assert.deepEqual(newIn(source, ["fr", "Une semaine avec neuf mules"]), ["Une semaine", "neuf"]);
});

test("words between a number and its unit do not hide it", () => {
  const source: [ContentLocale, string] = ["en", "Four walking days, two short hours a day."];
  assert.deepEqual(newIn(source, ["fr", "Quatre jours de marche, deux petites heures par jour"]), []);
  assert.deepEqual(newIn(source, ["en", "Six walking days"]), ["Six walking days"]);
});

test("round amounts, percentages and years count as figures", () => {
  const source: [ContentLocale, string] = ["en", "Guides since 1998."];
  assert.deepEqual(newIn(source, ["fr", "Des guides depuis 1998"]), []);
  assert.deepEqual(newIn(source, ["fr", "Des guides depuis 1989, 100 % satisfaits, une centaine de voyageurs, dix ans d'expérience"]), [
    "1989",
    "100 %",
    "centaine de voyageurs",
    "dix ans",
  ]);
  assert.deepEqual(newIn(source, ["en", "Dozens of trips, thousands of travellers"]), ["Dozens", "thousands of travellers"]);
});

test("a long text is read quickly", () => {
  const text = "Walk 4,167 m in four to five hours, then twenty-one days and 12 km with one of the 3 guides. ".repeat(600);
  const start = performance.now();
  assert.equal(findFigures(fold(text), "en").length, 600 * 7);
  assert.ok(performance.now() - start < 1500);
});
