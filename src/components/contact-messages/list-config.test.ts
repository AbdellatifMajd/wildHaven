import assert from "node:assert/strict";
import { test } from "node:test";
import type { ContactMessageDTO } from "@/types/entities";
import { statusOf, summaryOf } from "./list-config";

const MESSAGE: ContactMessageDTO = {
  id: "m1",
  name: "Test Visitor",
  email: "visitor@example.test",
  phone: null,
  message: "Mount Toubkal Trek\nhttps://example.test/treks/toubkal\nDate: not fixed yet\nPeople: 2 adults\n\nWe are vegetarian.",
  locale: "en",
  answeredAt: null,
  createdAt: "2027-01-01T10:00:00.000Z",
};

test("the words of the visitor are seen in the list, the address of the trip is not", () => {
  assert.equal(summaryOf(MESSAGE, 160), "Mount Toubkal Trek · Date: not fixed yet · People: 2 adults · We are vegetarian.");
});

test("a link inside a sentence stays, a long message is cut", () => {
  const message = `See https://example.test/a now\n${"word ".repeat(60)}`;
  const summary = summaryOf({ ...MESSAGE, message }, 60);
  assert.match(summary, /^See https:\/\/example\.test\/a now · word word/);
  assert.ok(summary.length <= 61 && summary.endsWith("…"));
});

test("a message waits until the team says that it is answered", () => {
  assert.equal(statusOf(MESSAGE), "waiting");
  assert.equal(statusOf({ ...MESSAGE, answeredAt: "2027-01-02T10:00:00.000Z" }), "answered");
});
