import assert from "node:assert/strict";
import { test } from "node:test";
import { excerpt, stripHtml } from "./text";

test("a rich text becomes one line: its blocks and the cells of its tables stay apart", () => {
  assert.equal(stripHtml("<h2>Quand partir&nbsp;?</h2><p>Au printemps<br>ou en <strong>automne</strong>.</p>"), "Quand partir ? Au printemps ou en automne.");
  assert.equal(stripHtml("<ul><li>De l'eau</li><li>Un chapeau</li></ul>"), "De l'eau Un chapeau");
  assert.equal(
    stripHtml('<table><thead><tr><th scope="col">Mois</th><th scope="col">Neige</th></tr></thead><tbody><tr><td>Mai</td><td>Non</td></tr></tbody></table>'),
    "Mois Neige Mai Non",
  );
  assert.equal(stripHtml("<p></p>"), "");
});

test("a long text is cut between two words", () => {
  assert.equal(excerpt("Deux jours de marche", 40), "Deux jours de marche");
  assert.equal(excerpt("Deux jours de marche dans la vallée", 24), "Deux jours de marche…");
  assert.equal(excerpt("Le Toubkal,\n 4\u00A0167\u00A0m", 40), "Le Toubkal, 4\u00A0167\u00A0m");
});
