import assert from "node:assert/strict";
import { test } from "node:test";
import { changesOf, clashesWith, withChanges } from "./form-changes";

const OPENED = {
  texts: { en: { title: "Lake", faq: [] as object[] }, fr: { title: "Lac", faq: [] as object[] } },
  alts: { "/uploads/a.b.webp": { en: "A lake" } } as Record<string, Record<string, string>>,
  level: 2,
  map: { stops: ["Imlil"], visible: true },
  gallery: [{ id: "a" }, { id: "b" }, { id: "c" }],
  destinationIds: ["x"],
};
type Form = typeof OPENED;

const edit = (change: Partial<Form>, form = OPENED): Form => ({ ...form, ...change });
const write = (locale: "en" | "fr", texts: Partial<Form["texts"]["en"]>, form = OPENED) =>
  edit({ texts: { ...form.texts, [locale]: { ...form.texts[locale], ...texts } } }, form);

/** What a form shows once the changes of `mine` are put on `theirs`. */
const merge = (mine: Form, theirs: Form) => withChanges(theirs, changesOf(OPENED, mine));
const pathsOf = (changes: { path: string[] }[]) => changes.map(({ path }) => path);

test("a form that nobody touched has no change", () => {
  assert.deepEqual(changesOf(OPENED, structuredClone(OPENED)), []);
});

test("a change is one text, or a whole value", () => {
  const mine = write("fr", { title: "Lac d'Ifni" }, edit({ map: { stops: ["Imlil", "Refuge"], visible: true } }));
  assert.deepEqual(changesOf(OPENED, mine), [
    { path: ["texts", "fr", "title"], from: "Lac", to: "Lac d'Ifni" },
    { path: ["map"], from: { stops: ["Imlil"], visible: true }, to: { stops: ["Imlil", "Refuge"], visible: true } },
  ]);
});

test("the text of a photo is found whatever its address, and a text typed then erased changes nothing", () => {
  const described = edit({ alts: { ...OPENED.alts, "/uploads/a.b.webp": { en: "A lake", fr: "Un lac" }, new: { fr: "" } } });
  assert.deepEqual(changesOf(OPENED, described), [{ path: ["alts", "/uploads/a.b.webp", "fr"], from: undefined, to: "Un lac" }]);
  assert.deepEqual(withChanges(edit({ alts: {} }), changesOf(OPENED, described)).alts, { "/uploads/a.b.webp": { fr: "Un lac" } });
});

test("what is put back leaves everything else as another person saved it", () => {
  const theirs = write("fr", { faq: [{ question: "Quand ?" }] }, write("en", { title: "Ifni" }, edit({ level: 4 })));
  const merged = merge(write("fr", { title: "Lac d'Ifni" }), theirs);
  assert.deepEqual(merged, write("fr", { title: "Lac d'Ifni" }, theirs));
  // Kept as JSON in the browser, a change is still the same.
  assert.deepEqual(withChanges(theirs, JSON.parse(JSON.stringify(changesOf(OPENED, write("fr", { title: "Lac d'Ifni" }))))), merged);
});

test("only a value changed on both sides, in two ways, is a clash", () => {
  const mine = write("fr", { title: "Lac d'Ifni" }, edit({ level: 3, destinationIds: ["x", "y"] }));
  const clashes = (theirs: Form) => pathsOf(clashesWith(theirs, changesOf(OPENED, mine)));
  assert.deepEqual(clashes(OPENED), []);
  assert.deepEqual(clashes(mine), []);
  assert.deepEqual(clashes(write("en", { title: "Ifni" }, edit({ destinationIds: [] }))), []);
  assert.deepEqual(clashes(write("fr", { title: "Ifni" }, edit({ level: 4 }))), [["texts", "fr", "title"], ["level"]]);
});

test("photos and links picked on both sides are all there, without those that were taken away", () => {
  const toItems = (letters: string) => [...letters].map((id) => ({ id }));
  const merged = (mine: string, theirs: string) =>
    merge(edit({ gallery: toItems(mine) }), edit({ gallery: toItems(theirs) })).gallery.map(({ id }) => id).join("");
  // Opened with a, b and c.
  assert.equal(merged("abcx", "ab"), "abx");
  assert.equal(merged("ac", "bac"), "ac");
  assert.equal(merged("abcx", "cba"), "cbax");
  assert.equal(merged("cax", "abcy"), "caxy");
  assert.equal(merged("xabc", "abcy"), "xabcy");
  assert.deepEqual(merge(edit({ destinationIds: ["x", "y"] }), edit({ destinationIds: ["z"] })).destinationIds, ["z", "y"]);
});

test("a photo that was picked stays the same file", () => {
  const photo = { id: "new", kind: "new", file: new File(["x"], "lake.webp") };
  const [, , , added] = merge(edit({ gallery: [...OPENED.gallery, photo] }), structuredClone(OPENED)).gallery;
  assert.equal(added, photo);
});
