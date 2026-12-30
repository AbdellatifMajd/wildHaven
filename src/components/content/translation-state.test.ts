import assert from "node:assert/strict";
import { test } from "node:test";
import type { TextKind, TextValue } from "@/modules/shared/text-fields";
import { pairLines, toPieces, translationState, withPieces, withTexts } from "./translation-state";

const state = (kind: TextKind, source: TextValue, target: TextValue, before = { source, target }) =>
  translationState({ kind, max: 191 }, { source, target }, before);

test("a text that is written nowhere is not to be translated", () => {
  assert.equal(state("line", " ", ""), null);
  assert.equal(state("rich", "<p></p>", ""), null);
  assert.equal(state("days", ["", ""], []), null);
});

test("a translation that no longer has a source is still shown", () => {
  assert.equal(state("line", "", "Azzaden Valley"), "done");
  assert.equal(state("line", "", "Azzaden Valley", { source: "Vallée de l'Azzaden", target: "Azzaden Valley" }), "toCheck");
});

test("a text is to be written, then done", () => {
  assert.equal(state("line", "Vallée de l'Azzaden", " "), "toWrite");
  assert.equal(state("rich", "<p>Un village.</p>", "<p></p>"), "toWrite");
  assert.equal(state("line", "Vallée de l'Azzaden", "Azzaden Valley"), "done");
});

test("a day, a line, a question or an answer that is missing is said", () => {
  assert.equal(state("days", ["Route.", "", "Descente."], ["Drive."]), "toComplete");
  assert.equal(state("days", ["Route.", "", "Descente."], ["Drive.", "", "Descent."]), "done");
  assert.equal(state("list", "Un guide\nLe déjeuner", "A guide"), "toComplete");
  assert.equal(state("list", "Un guide\nLe déjeuner", "A guide\n\nLunch"), "done");
  const faq = [{ question: "Que prévoir ?", answer: "De l'eau." }, { question: "Quand ?", answer: "" }];
  assert.equal(state("faq", faq, [{ question: "What to bring?", answer: "" }, { question: "When?", answer: "" }]), "toComplete");
  assert.equal(state("faq", faq, [{ question: "", answer: "" }, { question: "When?", answer: "" }]), "toComplete");
  assert.equal(state("faq", faq, [{ question: "What to bring?", answer: "Water." }, { question: "When?", answer: "" }]), "done");
});

test("a translation is to be checked again when only its source changed", () => {
  const before = { source: "Deux jours.", target: "Two days." };
  assert.equal(state("text", "Trois jours.", "Two days.", before), "toCheck");
  assert.equal(state("text", "Trois jours.", "Three days.", before), "done");
  assert.equal(state("text", "Deux jours.", "Two days on foot.", before), "done");
  assert.equal(state("text", "Trois jours.", "", { source: "Deux jours.", target: "" }), "toWrite");
});

test("lines stay next to their source while a list is being translated", () => {
  const source = "Un guide\n\nLe déjeuner\nLe transfert";
  assert.deepEqual(pairLines(source, "").map(({ target }) => target), ["", "", ""]);
  assert.deepEqual(pairLines(source, "\n\nThe transfer"), [
    { source: "Un guide", target: "" },
    { source: "Le déjeuner", target: "" },
    { source: "Le transfert", target: "The transfer" },
  ]);
  // Blank lines between the items of a complete list, and one item more than the source.
  assert.deepEqual(pairLines(source, "A guide\n\nLunch\n\nThe transfer").map(({ target }) => target), ["A guide", "Lunch", "The transfer"]);
  assert.deepEqual(pairLines("Un guide", "A guide\nLunch"), [{ source: "Un guide", target: "A guide" }, { source: "", target: "Lunch" }]);
});

test("a space typed at the end of a line stays: the next word can be written", () => {
  assert.deepEqual(pairLines("Un guide\nLe déjeuner", "A \nLunch").map(({ target }) => target), ["A ", "Lunch"]);
});

test("a piece written in the middle keeps its place; a pasted list fills the next lines", () => {
  const pairs = pairLines("Un guide\nLe déjeuner\nLe transfert", "");
  assert.deepEqual(withPieces(pairs, 1, ["Lunch"]), ["", "Lunch"]);
  assert.deepEqual(withPieces(pairs, 0, ["A guide", "Lunch", "The transfer"]), ["A guide", "Lunch", "The transfer"]);
  assert.deepEqual(withPieces(pairLines("Un guide\nLe déjeuner", "A guide\nLunch"), 1, [""]), ["A guide"]);
});

test("a day or an answer is written in its place, whatever is missing before it", () => {
  const days = ["Route.", "Sommet.", "Descente."];
  assert.deepEqual(withTexts("days", days, [], "2", ["Descent."]), ["", "", "Descent."]);
  const faq = [{ question: "Que prévoir ?", answer: "De l'eau." }, { question: "Quand ?", answer: "En mai." }];
  assert.deepEqual(withTexts("faq", faq, [], "1.answer", ["In May."]), [{ question: "", answer: "" }, { question: "", answer: "In May." }]);
  assert.deepEqual(toPieces("faq", faq, [{ question: "What to bring?", answer: "" }]).map(({ key, target }) => [key, target]), [
    ["0.question", "What to bring?"],
    ["0.answer", ""],
    ["1.question", ""],
    ["1.answer", ""],
  ]);
  assert.equal(withTexts("list", "Un guide\nLe déjeuner", "", "1", ["Lunch"]), "\nLunch");
});
