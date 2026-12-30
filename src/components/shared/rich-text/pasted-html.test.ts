import assert from "node:assert/strict";
import { test } from "node:test";
import { toGrid } from "./pasted-html";

const cell = (name: string, colSpan = 1, rowSpan = 1) => ({ name, colSpan, rowSpan });
const names = (rows: Parameters<typeof toGrid<ReturnType<typeof cell>>>[0]) => toGrid(rows).map((cells) => cells.map((item) => item?.name ?? "-").join(" "));

test("a table without merged cells stays as it is", () => {
  assert.deepEqual(names([[cell("a"), cell("b")], [cell("c"), cell("d")]]), ["a b", "c d"]);
});

test("a cell merged with the next ones leaves blanks, and the columns stay in line", () => {
  assert.deepEqual(names([[cell("Prix", 2), cell("Saison")], [cell("1"), cell("2"), cell("Mai")]]), ["Prix - Saison", "1 2 Mai"]);
});

test("a cell merged with the ones below keeps their place in the next rows", () => {
  assert.deepEqual(names([[cell("Refuge", 1, 2), cell("a")], [cell("b")], [cell("c"), cell("d")]]), ["Refuge a", "- b", "c d"]);
  assert.deepEqual(names([[cell("x"), cell("y", 1, 0)], [cell("z")]]), ["x y", "z -"]);
});

test("a cell merged in both directions, larger than the table", () => {
  assert.deepEqual(names([[cell("a", 2, 9), cell("b")], [cell("c")]]), ["a - b", "- - c"]);
});
