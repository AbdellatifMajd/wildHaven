import assert from "node:assert/strict";
import { test } from "node:test";
import { halfWidth, HEIGHT, placeName, projection, WIDTH, type SketchName } from "./sketch";

const LONG = "Sommet du Jbel Tasghimout";
/** With the letters of a phone. */
const isInside = ({ text, x, textAnchor }: SketchName) => {
  const width = text.length * 13;
  const left = x - { start: 0, middle: width / 2, end: width }[textAnchor];
  return left >= 0 && left + width <= WIDTH;
};

test("the places keep the proportions of the ground, inside the drawing", () => {
  const project = projection([
    [-8, 31],
    [-7.9, 31.1],
  ]);
  const [west, east] = [project([-8, 31]), project([-7.9, 31.1])];
  assert.ok(west.x < east.x && west.y > east.y);
  assert.ok(Math.abs((east.x - west.x) / (west.y - east.y) - Math.cos((31.05 * Math.PI) / 180)) < 1e-9);
  assert.ok([west, east].every(({ x, y }) => x >= 0 && x <= WIDTH && y >= 0 && y <= HEIGHT));
  // A single place stands in the middle.
  assert.deepEqual(projection([[-8, 31]])([-8, 31]), { x: WIDTH / 2, y: HEIGHT / 2 });
});

test("a short name is on the outer side of its pin, a long one under it", () => {
  assert.deepEqual(placeName("Marigha", { x: 200, y: 60 }, []), { text: "Marigha", x: 168, y: 60, textAnchor: "end" });
  assert.deepEqual(placeName("Amghrasse", { x: 400, y: 60 }, []), { text: "Amghrasse", x: 432, y: 60, textAnchor: "start" });
  assert.deepEqual(placeName(LONG, { x: 300, y: 200 }, []), { text: LONG, x: 300, y: 244, textAnchor: "middle" });
  const atTheEdge = [placeName(LONG, { x: 515, y: 200 }, []), placeName(LONG, { x: 80, y: 200 }, [])];
  assert.deepEqual(atTheEdge.map(({ textAnchor }) => textAnchor), ["end", "start"]);
  assert.ok(atTheEdge.every(isInside));
});

test("a long name neither hides another pin nor leaves the drawing", () => {
  const pin = { x: 515, y: 330 };
  assert.equal(placeName(LONG, pin, [{ x: 430, y: 375 }]).y, 286);
  assert.equal(placeName(LONG, { ...pin, y: 396 }, []).y, 352);
  // Nowhere is free: under, as usual.
  assert.equal(placeName(LONG, pin, [{ x: 430, y: 375 }, { x: 430, y: 285 }]).y, 374);
});

test("a name wider than the drawing is shortened", () => {
  const name = placeName("Tizi n'Ouanoums, le col qui sépare la vallée du lac Ifni et celle de Toubkal", { x: 80, y: 80 }, []);
  assert.ok(name.text.endsWith("…") && name.text.startsWith("Tizi n'Ouanoums"));
  assert.ok(isInside(name));
});

test("a pin with a flag is longer, and its name stands further", () => {
  const plain = halfWidth("2", { isStart: false, isEnd: false });
  const both = halfWidth("1 · 5", { isStart: true, isEnd: true });
  assert.ok(both > plain);
  const [near, far] = [plain, both].map((half) => placeName("Imlil", { x: 400, y: 60 }, [], half).x);
  assert.ok(far - near >= both - plain);
});
