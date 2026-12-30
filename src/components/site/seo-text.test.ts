import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DESCRIPTION_MAX,
  guideTitle,
  localPlace,
  ownTitle,
  placeTitle,
  TITLE_MAX,
  tripDescription,
  tripTitle,
  wholeSentences,
  withNames,
} from "./seo-text";

const trek = { title: "Mount Toubkal Trek", kind: "trek" as const, days: 4, metaTitle: "" };

test("the title gives the length and the place, and never cuts the name", () => {
  assert.equal(tripTitle(trek, "en"), "Mount Toubkal Trek, 4 days, High Atlas | Wild Haven");
  assert.equal(tripTitle({ ...trek, title: "Trek du mont Toubkal" }, "fr"), "Trek du mont Toubkal, 4 jours, Haut Atlas | Wild Haven");
  assert.equal(tripTitle({ ...trek, title: "Valles del Atlas", days: 3 }, "es"), "Valles del Atlas, 3 días, Marruecos | Wild Haven");
  const long = "Découverte des villages berbères et des hautes vallées du massif du Toubkal";
  assert.equal(tripTitle({ ...trek, title: long }, "fr"), long);
});

test("the destination of the trip comes before the region, unless the name says it", () => {
  assert.equal(tripTitle(trek, "en", "Imlil"), "Mount Toubkal Trek, 4 days, Imlil | Wild Haven");
  assert.equal(tripTitle({ ...trek, title: "Ouirgane Hiking", days: 2 }, "en", "Ouirgane"), "Ouirgane Hiking, 2 days, High Atlas | Wild Haven");
});

test("an excursion has no number of days", () => {
  assert.equal(tripTitle({ ...trek, kind: "excursion", title: "Horse Riding in Ouirgane", days: 1 }, "en"), "Horse Riding in Ouirgane, High Atlas | Wild Haven");
});

test("a title written in the dashboard is kept as it is, with the brand when there is room", () => {
  assert.equal(tripTitle({ ...trek, metaTitle: "Climb Toubkal" }, "en"), "Climb Toubkal | Wild Haven");
  assert.equal(ownTitle("Wild Haven: High Atlas treks"), "Wild Haven: High Atlas treks");
  const long = "Trekking and hiking in the High Atlas mountains of Morocco with us";
  assert.equal(ownTitle(long), long);
});

test("the description keeps whole sentences, then says where the trip starts", () => {
  const trip = {
    summary:
      "Two days to the summit of Toubkal, 4,167 m, the highest mountain in North Africa, for walkers who are short on time. No technical climbing, but a long second day on scree, at altitude.",
    startPoint: "Imlil, after pick-up at your accommodation in Marrakech",
    metaDescription: "",
  };
  const text = tripDescription(trip, "en");
  assert.equal(
    text,
    "Two days to the summit of Toubkal, 4,167 m, the highest mountain in North Africa, for walkers who are short on time. Start: Imlil. Pick-up in Marrakech.",
  );
  assert.ok(text.length <= DESCRIPTION_MAX);
  assert.equal(tripDescription({ ...trip, metaDescription: "Mine" }, "en"), "Mine");
});

test("a sentence that is too long stops at the end of one of its parts", () => {
  const text = `Trois jours dans le Haut Atlas occidental, ${"sur des sentiers de haute montagne ".repeat(2)}, ${"à travers les villages ".repeat(6)}`;
  const cut = wholeSentences(text);
  assert.ok(cut.length <= DESCRIPTION_MAX);
  assert.ok(cut.endsWith("montagne…"));
  assert.equal(wholeSentences(""), "");
  const list = "Our treks to the summit start in Imlil, at its foot, and take two, four or seven days";
  assert.equal(wholeSentences(`${list}.`, list.length - 8), "Our treks to the summit start in Imlil, at its foot…");
  assert.equal(wholeSentences("A walk to Toubkal, the highest summit, at 4,167 metres.", 50), "A walk to Toubkal, the highest summit…");
});

test("a short beginning is followed by a part of the next sentence", () => {
  const next = "Our three treks to the summit start there, and two treks that come from Ouirgane end there, after two or four days on foot.";
  assert.equal(
    wholeSentences(`Imlil is at the foot of Toubkal, in the High Atlas. ${next}`),
    "Imlil is at the foot of Toubkal, in the High Atlas. Our three treks to the summit start there, and two treks that come from Ouirgane end there…",
  );
  assert.equal(wholeSentences("Le Toubkal,\n 4\u00A0167\u00A0m."), "Le Toubkal, 4\u00A0167\u00A0m.");
  const half = "Ouirgane is a Berber village about 60 km south of Marrakech, among walnut trees and junipers.";
  assert.equal(wholeSentences(`${half} ${next}`), half);
});

test("the place of the settings follows the language of the page, whatever the one it was written in", () => {
  assert.equal(localPlace("Ouirgane, High Atlas, Morocco", "fr"), "Ouirgane, Haut Atlas, Maroc");
  assert.equal(localPlace("Ouirgane, Haut Atlas, Maroc", "es"), "Ouirgane, Alto Atlas, Marruecos");
  assert.equal(localPlace("Ouirgane, Alto Atlas, Marruecos", "en"), "Ouirgane, High Atlas, Morocco");
  assert.equal(localPlace("Imlil", "fr"), "Imlil");
});

test("a destination announces what really starts from there", () => {
  const place = { name: "Imlil", metaTitle: "" };
  assert.equal(placeTitle(place, { treks: true, excursions: false }, "en"), "Imlil: treks, High Atlas | Wild Haven");
  assert.equal(placeTitle(place, { treks: true, excursions: true }, "fr"), "Imlil : treks et excursions, Haut Atlas | Wild Haven");
  assert.equal(placeTitle(place, { treks: false, excursions: false }, "es"), "Imlil, Alto Atlas | Wild Haven");
});

test("a guide keeps its question whole", () => {
  assert.equal(guideTitle({ title: "Imlil or Ouirgane?", metaTitle: "" }), "Imlil or Ouirgane? | Wild Haven");
  const question = "Quelle randonnée choisir depuis Marrakech selon la saison ?";
  assert.ok(question.length <= TITLE_MAX);
  assert.equal(guideTitle({ title: question, metaTitle: "" }), question);
});

test("the description of a list names what is on it, as many as there is room for", () => {
  const toText = (names: string) => `Our destinations: ${names}.`;
  assert.equal(withNames(["Imlil", "Ouirgane", "Azzaden"], toText, "en"), "Our destinations: Imlil, Ouirgane and Azzaden.");
  assert.equal(withNames(["Imlil", "Ouirgane"], toText, "fr"), "Our destinations: Imlil et Ouirgane.");
  const many = Array.from({ length: 30 }, (_, index) => `Valley ${index + 1}`);
  const cut = withNames(many, toText, "en");
  assert.ok(cut.startsWith("Our destinations: Valley 1, Valley 2"));
  assert.ok(cut.endsWith("Valley 13…"), cut);
  assert.ok(cut.length <= DESCRIPTION_MAX);
  const long = "x".repeat(200);
  assert.equal(withNames([long, "Imlil"], toText, "en"), `Our destinations: ${long}…`);
});
