import assert from "node:assert/strict";
import { test } from "node:test";
import { fromSections, toSections } from "./details";

const TEXT = "Who can join?\nBeginners\nCouples\n\nSafety\nHelmets on.";

test("sections are read from one text and written back the same", () => {
  assert.deepEqual(toSections(TEXT), [
    { title: "Who can join?", text: "Beginners\nCouples" },
    { title: "Safety", text: "Helmets on." },
  ]);
  assert.equal(fromSections(toSections(TEXT)), TEXT);
});

test("a section without its text is kept, an empty one is not", () => {
  assert.deepEqual(toSections("Equipment"), [{ title: "Equipment", text: "" }]);
  assert.equal(fromSections([{ title: "Equipment", text: "" }, { title: " ", text: "" }]), "Equipment");
  assert.deepEqual(toSections(""), []);
});
