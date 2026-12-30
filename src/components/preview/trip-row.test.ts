import assert from "node:assert/strict";
import { test } from "node:test";
import type { GalleryItem } from "@/types/images";
import { toForm, type ExperienceForm } from "../experiences/form/model";
import { localizeTrip, toTripSource } from "../site/trip";
import { toTripRow } from "./trip-row";

const write = (form: ExperienceForm, locale: "en" | "fr", texts: Partial<ExperienceForm["texts"]["en"]>): ExperienceForm => ({
  ...form,
  texts: { ...form.texts, [locale]: { ...form.texts[locale], ...texts } },
});
const saved = (url: string): GalleryItem => ({ id: url, kind: "existing", url });
const added = (previewUrl: string): GalleryItem => ({ id: "added", kind: "new", file: new File([], "photo.jpg"), previewUrl });

test("an experience that is just started already has a page", () => {
  const { trip } = toTripSource(toTripRow(toForm()));
  assert.equal(trip.title, "");
  assert.equal(trip.kind, "excursion");
  assert.deepEqual([trip.photos, trip.faq, trip.journey], [[], [], null]);
});

test("without a type yet, the number of days says which one it is", () => {
  assert.equal(toTripRow({ ...toForm(), days: 3 }).type, "TOUR");
  assert.equal(toTripRow({ ...toForm(), days: 3, type: "EXCURSION" }).type, "EXCURSION");
});

test("the page is the one that the site would show", () => {
  const form = write(write({ ...toForm(), distanceKm: "12,5", ascentM: "1 850" }, "fr", { title: "Une journée", itinerary: ["Marche."] }), "en", {
    title: "A day",
    highlights: "A view",
  });
  const source = toTripSource(toTripRow(form));
  const french = localizeTrip(source, "fr");
  assert.equal(french.title, "Une journée");
  assert.deepEqual(french.itinerary, ["Marche."]);
  assert.deepEqual(french.english, ["highlights"], "a text that is not translated is shown in English");
  assert.deepEqual([french.distanceKm, french.ascentM], [12.5, 1850]);
});

test("an experience written in French only keeps its name on the English page", () => {
  const source = toTripSource(toTripRow(write(toForm(), "fr", { title: "Une journée" })));
  assert.equal(localizeTrip(source, "en").title, "Une journée");
});

test("the photos keep their order, and their texts follow them", () => {
  const form = { ...toForm(), gallery: [added("blob:one"), saved("/uploads/experiences/a.webp")], alts: { added: { fr: "Un col" } } };
  const row = toTripRow(form);
  assert.deepEqual(row.images, ["blob:one", "/uploads/experiences/a.webp"]);
  assert.deepEqual(row.imageAlts, { "blob:one": { fr: "Un col" }, "/uploads/experiences/a.webp": {} });
});

test("a new photo on a stop does not hide the map", () => {
  const stop = { id: "imlil", role: "start", day: 1, name: "Imlil", position: [-7.92, 31.13], verified: true, image: "added" } as const;
  const form = toForm();
  const map = { ...form.map, status: "VERIFIED", visible: true, stops: [stop] } as unknown as ExperienceForm["map"];
  const trip = localizeTrip(toTripSource(toTripRow({ ...form, map, gallery: [added("blob:one")] })), "fr");
  assert.equal(trip.journey?.stops[0].name, "Imlil");
});
