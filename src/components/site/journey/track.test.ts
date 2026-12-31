import assert from "node:assert/strict";
import { test } from "node:test";
import type { LngLat } from "@/utils/geo";
import { arrowsAlong, hasLink, trackOf, type TrackStop } from "./track";

const [a, b, c]: LngLat[] = [[-7.92, 31.13], [-7.92, 31.1], [-7.9, 31.07]];
const bend: LngLat = [-7.926, 31.115];
const at = (position: LngLat | null, route?: LngLat[]): TrackStop => ({ position, leg: { mode: "walk", route: route ?? null } });
/** Each line begins where the one before ended. */
const isContinuous = (stops: TrackStop[]) => trackOf(stops).every(({ points }, index, lines) => index === 0 || points[0].join() === lines[index - 1].points.at(-1)?.join());

test("without any path, links join the places in order", () => {
  const stops = [at(a), at(b), at(c)];
  assert.deepEqual(trackOf(stops), [{ mode: "link", points: [a, b] }, { mode: "link", points: [b, c] }]);
  assert.equal(hasLink(stops), true);
});

test("a path is followed wherever there is one", () => {
  const stops = [at(a), at(b, [a, bend, b]), at(c)];
  assert.deepEqual(trackOf(stops).map(({ mode, points }) => [mode, points.length]), [["walk", 3], ["link", 2]]);
  assert.equal(hasLink(stops.slice(0, 2)), false);
});

test("the line never stops: a path that ends close to a place is drawn as far as its pin, a gap is a link", () => {
  const close: LngLat = [-7.9205, 31.1005];
  const near = [at(a), at(b, [a, bend, close]), at(c, [close, [-7.91, 31.08], c])];
  assert.equal(isContinuous(near), true);
  assert.deepEqual(trackOf(near).map(({ mode, points }) => [mode, points.at(-1)]), [["walk", b], ["walk", c]]);
  const far = [at(a), at(b, [a, bend, [-7.92, 31.108]])];
  assert.deepEqual(trackOf(far).map(({ mode }) => mode), ["walk", "link"]);
  assert.equal(isContinuous(far), true);
});

test("a place without a position is skipped, and one where nobody moves has no line", () => {
  assert.deepEqual(trackOf([at(a), at(null), at(c)]), [{ mode: "link", points: [a, c] }]);
  assert.deepEqual(trackOf([at(a), at(a)]), []);
  assert.deepEqual(trackOf([at(null), at(b)]), []);
});

test("the arrows follow the line, away from its ends", () => {
  const line = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }];
  assert.deepEqual(arrowsAlong(line, 100), [{ x: 35, y: 0, angle: 0 }, { x: 100, y: 35, angle: 90 }]);
  assert.deepEqual(arrowsAlong(line.slice(0, 2), 1000), [{ x: 35, y: 0, angle: 0 }]);
  // The way back: not on the arrow of the way out.
  assert.deepEqual(arrowsAlong([line[1], line[0]], 1000), [{ x: 65, y: 0, angle: 180 }]);
  assert.deepEqual(arrowsAlong([line[0], line[0]], 100), []);
});
