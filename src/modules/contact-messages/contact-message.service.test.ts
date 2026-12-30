import assert from "node:assert/strict";
import { test } from "node:test";
import type { ContactMessageRepository } from "./contact-message.repository";
import { createContactMessageSchema, type UpdateContactMessageInput } from "./contact-message.schema";
import { ContactMessageService } from "./contact-message.service";

const MESSAGE = { name: "Test Visitor", email: "visitor@example.test", message: "Which trek for two beginners?" };

type Stored = Parameters<ContactMessageRepository["update"]>[1];

/** What would be stored for a message of the team's screen. */
async function changed(answeredAt: Date | null, changes: UpdateContactMessageInput) {
  let stored: Stored = {};
  const messages = {
    findById: async () => ({ id: "m1", answeredAt }),
    update: async (_id: string, data: Stored) => (stored = data),
  };
  await new ContactMessageService(messages as unknown as ContactMessageRepository).update("m1", changes);
  return stored;
}

test("a message is marked as answered, and back", async () => {
  assert.ok((await changed(null, { answered: true })).answeredAt instanceof Date);
  assert.deepEqual(await changed(new Date(), { answered: false }), { answeredAt: null });
});

test("answered twice, it keeps the day of the first answer", async () => {
  const first = new Date("2026-08-01T10:00:00Z");
  assert.deepEqual(await changed(first, { answered: true }), { answeredAt: first });
});

test("a number that gets its country code changes nothing else, and is never emptied", async () => {
  assert.deepEqual(await changed(new Date(), { phone: "+33 6 12 34 56 78" }), { phone: "+33 6 12 34 56 78" });
  assert.deepEqual(await changed(null, { phone: "" }), {});
});

test("a message needs no phone; an empty one is not stored", () => {
  assert.equal(createContactMessageSchema.parse(MESSAGE).phone, undefined);
  assert.equal(createContactMessageSchema.parse({ ...MESSAGE, phone: "" }).phone, undefined);
  assert.equal(createContactMessageSchema.parse({ ...MESSAGE, phone: "+34 600 000 000" }).phone, "+34 600 000 000");
});

test("the language of the page is kept with the message", () => {
  assert.equal(createContactMessageSchema.parse({ ...MESSAGE, locale: "fr" }).locale, "fr");
});
