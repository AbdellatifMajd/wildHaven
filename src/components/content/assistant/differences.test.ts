import assert from "node:assert/strict";
import { test } from "node:test";
import { differences, linesOf, type Run } from "./differences";

/** "Two [short] days": what changed is between brackets. */
const marked = (runs: readonly Run[]) => runs.map(({ text, isChanged }) => (isChanged ? `[${text}]` : text)).join("");
const both = (before: string, after: string) => {
  const result = differences(before, after);
  return [marked(result.before), marked(result.after)];
};
const whole = (runs: readonly Run[]) => runs.map(({ text }) => text).join("");

test("only the words that change are marked", () => {
  assert.deepEqual(both("Two long days of walking", "Two days of walking uphill"), ["Two [long ]days of walking", "Two days of walking [uphill]"]);
  assert.deepEqual(both("Imlil", "Imlil"), ["Imlil", "Imlil"]);
  assert.deepEqual(both("", "Imlil"), ["", "[Imlil]"]);
});

test("a word stays the same when only the sign after it changes", () => {
  assert.deepEqual(both("Au Nord, pour les marcheurs.", "Au Nord. Il convient aux marcheurs."), ["Au Nord[, pour les ]marcheurs.", "Au Nord[. Il convient aux ]marcheurs."]);
  assert.deepEqual(both("Neuf heures.", "Neuf heures, avec un guide."), ["Neuf heures.", "Neuf heures[, avec un guide]."]);
});

test("a few small words between two changes are not shown as common", () => {
  assert.deepEqual(both("Départ de Marrakech", "Nuit de repos"), ["[Départ de Marrakech]", "[Nuit de repos]"]);
  assert.deepEqual(both("Traversée de la vallée", "Montée de la crête"), ["[Traversée de la vallée]", "[Montée de la crête]"]);
});

test("the runs are cut where the lines end", () => {
  const runs = [{ text: "Jour 1\nImlil, ", isChanged: false }, { text: "puis Aremd.\nJour 2\n", isChanged: true }, { text: "Retour.", isChanged: false }];
  assert.deepEqual(linesOf(runs).map(marked), ["Jour 1", "Imlil, [puis Aremd.]", "[Jour 2]", "Retour."]);
});

test("each side keeps its own text, with its line breaks and its spaces", () => {
  const [before, after] = ["Un  refuge,\n4\u00A0167\u00A0m.\n\nUn thé", "Un refuge,\n4 167 m.\nUn thé\n\nDemain"];
  const result = differences(before, after);
  assert.equal(whole(result.before), before);
  assert.equal(whole(result.after), after);
  assert.ok(result.before.every(({ isChanged }) => !isChanged));
});

test("a long article is compared line by line, in a moment", () => {
  const line = (index: number, end: string) => `${"mot ".repeat(200)}${index} ${end}`;
  const text = (end: string) => Array.from({ length: 60 }, (_, index) => line(index, end)).join("\n");
  const startedAt = performance.now();
  const { after } = differences(text("ancien"), text("nouveau"));
  assert.equal(after.filter(({ isChanged }) => isChanged).length, 60);
  assert.ok(performance.now() - startedAt < 1000);
});

test("two very long texts without the same lines are shown as changed, without blocking the page", () => {
  const { before, after } = differences("un ".repeat(5000), `${"deux ".repeat(5000)}\nfin`);
  assert.deepEqual([before.length, after.length], [1, 1]);
});
