import assert from "node:assert/strict";
import { test } from "node:test";
import { findDoubts, findPhotoDoubts, readSource } from ".";

const SOURCE = readSource(
  [
    { text: "Four days from Imlil to the summit of Toubkal, 4,167 m. Lunch and a local guide.", locale: "en" },
    { text: "Duration: 4 days", locale: "en" },
  ],
  4,
);

test("a faithful translation raises no doubt", () => {
  const text = "Quatre jours d'Imlil au sommet du Toubkal, 4 167 m. Déjeuner et guide local. Le troisième jour, départ matinal.";
  assert.deepEqual(findDoubts({ text, locale: "fr" }, SOURCE), []);
});

test("everything that was added is reported once, in the order of the text", () => {
  const text = "Cinq jours d'Imlil à Tacheddirt, à 2 300 m, avec un guide diplômé. Encore cinq jours à Tacheddirt.";
  assert.deepEqual(findDoubts({ text, locale: "fr" }, SOURCE), ["cinq jours", "Tacheddirt", "2 300 m", "diplômé"]);
});

test("a number without a unit is shown with the next word", () => {
  assert.deepEqual(findDoubts({ text: "Trois vallées et un guide.", locale: "fr" }, SOURCE), ["Trois vallées"]);
});

test("a phone number, a site or an address that was not in the texts is reported whole", () => {
  const text = "Call +212 600 00 00 00, write to hello@example.com or see www.example.com/offer today.";
  assert.deepEqual(findDoubts({ text, locale: "en" }, SOURCE), ["+212 600 00 00 00", "hello@example.com", "www.example.com/offer"]);
  const known = readSource([{ text, locale: "en" }], 0);
  assert.deepEqual(findDoubts({ text: "Écrivez à hello@example.com.", locale: "fr" }, known), []);
});

test("on a photo, a place is always a doubt and people can be counted", () => {
  assert.deepEqual(findPhotoDoubts({ text: "Two walkers and three mules on a path above Imlil", locale: "en" }), ["Imlil"]);
  assert.deepEqual(findPhotoDoubts({ text: "Deux marcheurs sur une crête enneigée à 4 167 m", locale: "fr" }), ["4 167 m"]);
  assert.deepEqual(findPhotoDoubts({ text: "Un village de terre dans une vallée du Haut Atlas", locale: "fr" }), []);
});
