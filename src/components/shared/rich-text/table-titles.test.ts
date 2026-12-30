import assert from "node:assert/strict";
import { test } from "node:test";
import { EditorState } from "@tiptap/pm/state";
import { getSchema } from "@tiptap/react";
import { writingExtensions } from "./extensions";
import { fixTableTitles } from "./table-titles";

const schema = getSchema(writingExtensions(""));
const { table, tableRow, tableHeader, tableCell, paragraph } = schema.nodes;

/** A cell in one letter: "c" is the title of a column, "r" the title of a row, "-" a text. */
const toCell = (letter: string) => {
  const content = paragraph.create(null, schema.text(`cell ${letter}`));
  return letter === "-" ? tableCell.create(null, content) : tableHeader.create({ scope: letter === "c" ? "col" : "row" }, content);
};
const toTable = (rows: string[]) => table.create(null, rows.map((row) => tableRow.create(null, [...row].map(toCell))));

/** The tables of a text after the correction, in the same letters; null when nothing had to change. */
function fix(...tables: string[][]) {
  const before = paragraph.create(null, schema.text("A text before"));
  const doc = schema.node("doc", null, tables.flatMap((rows) => [before, toTable(rows)]));
  const change = fixTableTitles(EditorState.create({ doc }));
  if (!change) return null;
  change.doc.check();
  assert.equal(change.doc.textContent, doc.textContent);
  return change.doc.children
    .filter(({ type }) => type === table)
    .map(({ children }) => children.map((row) => row.children.map(({ type, attrs }) => (type === tableCell ? "-" : attrs.scope[0])).join("")));
}

test("the first row holds the titles of the columns", () => {
  assert.deepEqual(fix(["---", "---"]), [["ccc", "---"]]);
  assert.deepEqual(fix(["r--", "r--"]), [["ccc", "r--"]]);
});

test("the titles of the first column stay titles", () => {
  assert.equal(fix(["ccc", "r--", "r--", "---"]), null);
  assert.deepEqual(fix(["ccc", "c--"]), [["ccc", "r--"]]);
});

test("there is no title anywhere else", () => {
  assert.deepEqual(fix(["ccc", "ccc", "--r"]), [["ccc", "r--", "---"]]);
});

test("each table of a text is corrected, wherever it is", () => {
  assert.deepEqual(fix(["cc", "--"], ["--", "-c"], ["cc", "r-"]), [["cc", "--"], ["cc", "--"], ["cc", "r-"]]);
});
