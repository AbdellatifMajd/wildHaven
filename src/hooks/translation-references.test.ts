import assert from "node:assert/strict";
import { test } from "node:test";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { isBehind, newReferences, nextReferences, textsToRead, withRead } from "./translation-references";

const TEXTS = {
  en: { title: "Lake", description: "Two days.", metaTitle: "Lake trek" },
  fr: { title: "Lac", description: "Deux jours.", metaTitle: "Trek au lac" },
  es: { title: "Lago", description: "", metaTitle: "Lago" },
};
type Texts = typeof TEXTS;
const write = (texts: Texts, locale: ContentLocale, changes: Partial<Texts["en"]>): Texts => ({ ...texts, [locale]: { ...texts[locale], ...changes } });

test("a translation is behind when only its original changed", () => {
  const before = { source: "Deux jours.", target: "Two days." };
  assert.equal(isBehind({ source: "Trois jours.", target: "Two days." }, before), true);
  assert.equal(isBehind({ source: "Trois jours.", target: "Three days." }, before), false);
  assert.equal(isBehind({ source: " Deux jours.\n", target: "Two days." }, before), false);
  assert.equal(isBehind({ source: "Trois jours.", target: "" }, { source: "Deux jours.", target: "" }), false);
  // The original is written after its translation.
  assert.equal(isBehind({ source: "Deux jours.", target: "Two days." }, { source: "", target: "Two days." }), false);
});

test("a translation left behind is still to be read again after a save, and after the next one", () => {
  const saved = write(TEXTS, "fr", { description: "Trois jours.", metaTitle: "Lac d'Ifni" });
  const once = nextReferences(newReferences(TEXTS), saved);
  // Nothing is written in Spanish, and a search text follows no other.
  assert.deepEqual(textsToRead(once, saved, "fr"), ["description"]);
  const renamed = write(saved, "fr", { title: "Lac d'Ifni" });
  const twice = nextReferences(once, renamed);
  assert.deepEqual(textsToRead(twice, renamed, "fr"), ["title", "description"]);
  // Written again in English: only the name is left, for the two languages.
  const translated = write(renamed, "en", { description: "Three days." });
  assert.deepEqual(textsToRead(nextReferences(twice, translated), translated, "fr"), ["title"]);
});

test("a translation that was read again is right until its original changes once more", () => {
  const typed = write(TEXTS, "fr", { title: "Lac d'Ifni " });
  const read = withRead(newReferences(TEXTS), typed, "en", "title");
  // The Spanish name was not read.
  assert.deepEqual(textsToRead(read, typed, "fr"), ["title"]);
  const all = withRead(read, typed, "es", "title");
  assert.deepEqual(textsToRead(all, typed, "fr"), []);
  const saved = write(TEXTS, "fr", { title: "Lac d'Ifni" });
  const next = nextReferences(all, saved);
  assert.deepEqual(textsToRead(next, saved, "fr"), []);
  assert.deepEqual(textsToRead(next, write(saved, "fr", { title: "Lac" }), "fr"), ["title"]);
});
