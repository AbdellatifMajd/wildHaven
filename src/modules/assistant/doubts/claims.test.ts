import assert from "node:assert/strict";
import { test } from "node:test";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { fold } from "../readable";
import { newClaims } from "./claims";

type Text = [ContentLocale, string];

/** What `target` claims and `source` does not. */
const claimsIn = (source: Text, target: Text) =>
  newClaims({ text: fold(target[1]), locale: target[0] }, [{ text: fold(source[1]), locale: source[0] }]).map(({ start, end }) =>
    target[1].slice(start, end),
  );

const WALK: Text = ["en", "A walk from Imlil to the villages of the valley."];

test("a service, a certificate or a promise that nobody mentioned is reported", () => {
  assert.deepEqual(claimsIn(WALK, ["en", "A walk with a certified guide, travel insurance and free breakfast."]), [
    "certified",
    "insurance",
    "free",
    "breakfast",
    "guide",
  ]);
  assert.deepEqual(claimsIn(WALK, ["fr", "Une marche facile, en toute sécurité, avec transfert depuis l'aéroport."]).toSorted(), [
    "aéroport",
    "en toute sécurité",
    "facile",
    "transfert",
  ]);
  assert.deepEqual(claimsIn(WALK, ["es", "Una caminata segura, con seguro y con el mejor precio."]).toSorted(), ["mejor", "precio", "segura", "seguro"]);
});

test("the same claim in another language is known", () => {
  const source: Text = ["en", "Transfers from Marrakech, a certified local guide, mules, lunch and a night in a guesthouse. No insurance."];
  assert.deepEqual(claimsIn(source, ["fr", "Transferts depuis Marrakech, guide local diplômé, mulets, déjeuner et nuit en gîte. Sans assurance."]), []);
  assert.deepEqual(claimsIn(source, ["es", "Traslados desde Marrakech, guía local titulado, mulas, almuerzo y noche en un albergue. Sin seguro."]), []);
});

test("a word that only looks like a claim is left alone", () => {
  assert.deepEqual(claimsIn(WALK, ["fr", "La marche a été longue. Le chemin assure une belle vue."]), []);
  assert.deepEqual(claimsIn(WALK, ["en", "You may stop in the village. Free time in the afternoon."]), []);
  assert.deepEqual(claimsIn(WALK, ["es", "Seguro que te gusta caminar."]), ["Seguro"], "a doubt is better than a missed insurance");
});

test("a season, a month and a superlative have to come from the owner", () => {
  assert.deepEqual(claimsIn(WALK, ["fr", "Idéal en été ou en octobre, dans la plus belle vallée."]).toSorted(), ["Idéal", "octobre", "plus belle", "été"]);
  assert.deepEqual(claimsIn(["en", "In summer or in October."], ["fr", "En été ou en octobre."]), []);
});

test("breakfast is not lunch, and a month is not a verb", () => {
  assert.deepEqual(claimsIn(["fr", "Petit déjeuner au village."], ["en", "Breakfast in the village."]), []);
  assert.deepEqual(claimsIn(["fr", "Petit déjeuner au village."], ["en", "Lunch in the village."]), ["Lunch"]);
  assert.deepEqual(claimsIn(["fr", "En mai et en juin."], ["en", "In May and June."]), []);
  assert.deepEqual(claimsIn(WALK, ["en", "In May and June, you may walk longer."]).toSorted(), ["June", "May"]);
  assert.deepEqual(claimsIn(WALK, ["fr", "Le Moyen Atlas, au printemps."]), ["printemps"]);
  assert.deepEqual(claimsIn(["fr", "Au printemps."], ["en", "In spring."]), []);
});

test("words in between and hyphens change nothing", () => {
  assert.deepEqual(claimsIn(WALK, ["en", "Pick-up at the hotel, air-conditioned minibus."]).toSorted(), ["Pick-up", "air-conditioned", "hotel", "minibus"]);
  assert.deepEqual(claimsIn(["fr", "Prise en charge à l'hôtel, minibus climatisé."], ["en", "Pick-up at the hotel, air-conditioned minibus."]), []);
});
