import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "./spreadsheet";

test("rows, separators, quotes and lines inside a cell", () => {
  const csv = toCsv([["Nom", "Adultes"], ['Anaïs "Nana"; Élodie\nDupont', 2]], ";");
  assert.equal(csv, '\uFEFF"Nom";"Adultes"\r\n"Anaïs ""Nana""; Élodie\nDupont";2');
  assert.equal(toCsv([["a", "b"]], ","), '\uFEFF"a","b"');
});

test("no text of a visitor is a formula", () => {
  for (const text of ['=HYPERLINK("https://example.test")', "+33 6 00 00 00 00", "-1", "@SUM(A1)", "\t=1", "\r=1"]) {
    const [, value] = /^\uFEFF"([^]*)"$/.exec(toCsv([[text]], ";")) ?? [];
    assert.ok(value.startsWith("'"), text);
  }
  assert.equal(toCsv([["Trek = 2 days"]], ";"), '\uFEFF"Trek = 2 days"');
});
