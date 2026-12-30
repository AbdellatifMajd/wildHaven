import assert from "node:assert/strict";
import { test } from "node:test";
import { withLastLine } from "./last-line";

test("a line follows a text that ends with a list, a table, a quote or a title", () => {
  for (const html of ["<ul><li><p>Water</p></li></ul>", "<table><tbody></tbody></table>", "<blockquote><p>a</p></blockquote>", "<h2>a</h2>"]) {
    assert.equal(withLastLine(html), `${html}<p></p>`);
  }
});

test("a text that ends with a paragraph, or that is empty, stays as it is", () => {
  for (const html of ["", "<p></p>", "<h2>a</h2><p>b</p>"]) assert.equal(withLastLine(html), html);
});
