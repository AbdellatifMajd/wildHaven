import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { readSignedToken, signedToken, type LinkUse } from "./signed-link";

const ID = "cmabcdefghijklmnopqrstuvw";
const SECRET = "a-secret-for-the-tests-of-32-characters-or-more";
const before = process.env.JWT_SECRET;

beforeEach(() => {
  process.env.JWT_SECRET = SECRET;
});
afterEach(() => {
  if (before === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = before;
});

test("a token gives back the id it was made for", () => {
  const token = signedToken("review", ID);
  assert.equal(readSignedToken("review", token), ID);
  // Goes in an address as it is.
  assert.match(token, /^[a-z0-9]+\.[A-Za-z0-9_-]{43}$/);
});

test("a changed id, a changed signature or another shape is refused", () => {
  const token = signedToken("review", ID);
  const [, signature] = token.split(".");
  const other = signature.startsWith("A") ? `B${signature.slice(1)}` : `A${signature.slice(1)}`;
  for (const forged of [
    `${ID.replace("a", "b")}.${signature}`,
    `${ID}.${other}`,
    `${ID}.${signature.slice(0, -1)}`,
    `${ID}.${signature}.`,
    `${ID}.`,
    ID,
    `.${signature}`,
    `${ID.toUpperCase()}.${signature}`,
    "",
    "../../etc/passwd",
  ]) {
    assert.equal(readSignedToken("review", forged), null, forged);
  }
});

test("a token signed for something else, or with another secret, is refused", () => {
  assert.equal(readSignedToken("review", signedToken("another use" as LinkUse, ID)), null);
  const token = signedToken("review", ID);
  process.env.JWT_SECRET = `${SECRET}-changed`;
  assert.equal(readSignedToken("review", token), null);
});

test("without a real secret nothing is signed nor read", () => {
  for (const secret of [undefined, "", "too short"]) {
    if (secret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = secret;
    assert.throws(() => signedToken("review", ID), /JWT_SECRET/);
    assert.throws(() => readSignedToken("review", `${ID}.signature`), /JWT_SECRET/);
  }
});
