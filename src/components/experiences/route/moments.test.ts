import assert from "node:assert/strict";
import { test } from "node:test";
import { fromMoments, isBlankMoment, isTitleShown, NEW_MOMENT, toMoments } from "./moments";

const programme = "Départ de Marigha : On part le matin.\nUn pique-nique au bord de la rivière.\n\nRetour  :  À pied.";

test("a line is a moment, with its title when it has one", () => {
  assert.deepEqual(toMoments(programme).map(({ title, text }) => [title, text]), [
    ["Départ de Marigha", "On part le matin."],
    ["", "Un pique-nique au bord de la rivière."],
    ["Retour", "À pied."],
  ]);
  assert.deepEqual(toMoments(""), []);
});

test("the lines that nobody changes stay as they were written", () => {
  const moments = toMoments(programme);
  assert.equal(fromMoments(moments, "fr"), programme.replace("\n\n", "\n"));
  const changed = moments.with(0, { ...moments[0], text: "On part à 8 h." });
  assert.equal(fromMoments(changed, "fr").split("\n")[0], "Départ de Marigha : On part à 8 h.");
  assert.equal(fromMoments(changed, "fr").split("\n")[2], "Retour  :  À pied.");
});

test("each language has its own colon; what is empty is not written", () => {
  assert.equal(fromMoments([{ title: "Lunch", text: "By the river" }], "en"), "Lunch: By the river");
  assert.equal(fromMoments([{ title: " Déjeuner ", text: "" }, NEW_MOMENT], "fr"), "Déjeuner");
  assert.deepEqual([isBlankMoment(NEW_MOMENT), isBlankMoment({ title: "", text: "a" })], [true, false]);
});

test("a title that the page would not show apart is told", () => {
  assert.equal(isTitleShown({ title: "Déjeuner", text: "Au bord de l'eau" }, "fr"), true);
  assert.equal(isTitleShown({ title: "Déjeuner. Repos", text: "Au bord de l'eau" }, "fr"), false);
  assert.equal(isTitleShown({ title: "x".repeat(90), text: "Au bord de l'eau" }, "fr"), false);
  assert.equal(isTitleShown({ title: "Déjeuner. Repos", text: "" }, "fr"), true);
});
