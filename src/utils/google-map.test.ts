import assert from "node:assert/strict";
import { test } from "node:test";
import { googleMapFrame, googleMapPage } from "./google-map";

const mid = "1AbCdEfGhIjKlMnOpQrStUvWxYz012345";

test("every link that Google gives for a map leads to its frame and to its page", () => {
  const links = [
    `https://www.google.com/maps/d/viewer?mid=${mid}&ll=31.1%2C-7.9&z=12`,
    `https://www.google.com/maps/d/u/0/edit?mid=${mid}&usp=sharing`,
    `https://www.google.com/maps/d/embed?mid=${mid}`,
    `https://www.google.fr/maps/d/viewer?hl=fr&mid=${mid}`,
  ];
  for (const link of links) {
    assert.equal(googleMapFrame(link), `https://www.google.com/maps/d/embed?mid=${mid}`);
    assert.equal(googleMapPage(link), `https://www.google.com/maps/d/viewer?mid=${mid}`);
  }
});

test("anything else is not a map made with Google My Maps", () => {
  const links = ["", "https://maps.app.goo.gl/abc", "https://www.google.com/maps/place/Imlil", `https://example.com/maps/d/viewer?mid=${mid}`];
  assert.deepEqual(links.map(googleMapFrame), [null, null, null, null]);
});
