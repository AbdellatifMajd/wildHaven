import assert from "node:assert/strict";
import { test } from "node:test";
import { passageOf } from "./passages";

const dayTitle = (number: number) => `Jour ${number}`;

test("the titles of an article are found on their lines, and a row of a table stays in one line", () => {
  const html =
    "<p>Deux villages.</p><h2>Comparés</h2><table><tbody><tr><th><p>Village</p></th><td><p>Imlil</p></td></tr><tr><th><p>Altitude</p></th><td><p>1 740 m</p></td></tr></tbody></table><h3>Et après ?</h3><ul><li><p>Tacheddirt</p></li></ul>";
  const { text, titles } = passageOf("rich", html, dayTitle);
  assert.deepEqual(text.split("\n"), ["Deux villages.", "Comparés", "Village | Imlil", "Altitude | 1 740 m", "Et après ?", "• Tacheddirt"]);
  assert.deepEqual([...titles], [1, 4]);
});

test("the days of a trip are named, a single day is not", () => {
  const { text, titles } = passageOf("days", ["Imlil.\n\nNuit au village.", "", "Retour."], dayTitle);
  assert.deepEqual(text.split("\n"), ["Jour 1", "Imlil.", "Nuit au village.", "Jour 2", "Jour 3", "Retour."]);
  assert.deepEqual([...titles], [0, 3, 4]);
  assert.deepEqual(passageOf("days", ["Imlil."], dayTitle), { text: "Imlil.", titles: new Set() });
});

test("each question is the title of its answer", () => {
  const { text, titles } = passageOf("faq", [{ question: "Où ?", answer: "À Imlil." }, { question: "Quand ?", answer: "En mai." }], dayTitle);
  assert.equal(text, "Où ?\nÀ Imlil.\nQuand ?\nEn mai.");
  assert.deepEqual([...titles], [0, 2]);
});

test("a text that says nothing has no line", () => {
  assert.deepEqual([passageOf("rich", "<p></p>", dayTitle), passageOf("days", ["", ""], dayTitle), passageOf("line", undefined, dayTitle)].map(({ text }) => text), ["", "", ""]);
});
