import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCALES, type Locale } from "@/components/site/i18n/config";
import type { BookingDTO, ReviewInviteDTO } from "@/types/entities";
import { askableBookings, firstNameOf, linkMessage } from "./link-message";

const URL = "https://site.test/review/abc.def";

const linkIn = (locale: Locale): ReviewInviteDTO => ({
  id: "i1",
  experienceId: "e1",
  bookingId: null,
  recipient: "Test Traveller",
  locale,
  expiresAt: "2027-05-01T10:00:00.000Z",
  usedAt: null,
  revokedAt: null,
  createdAt: "2027-03-02T10:00:00.000Z",
  url: URL,
  state: "active",
  experience: {
    names: {
      en: { title: "Ride", formula: null },
      fr: { title: "Balade", formula: null },
      es: { title: "Paseo", formula: null },
    },
  },
  booking: null,
  testimonialId: null,
});

test("the message is in the language of the traveller, with the link, the trip and the last day", () => {
  const expected = { en: ["Hello Test Traveller,", "Ride", "1 May 2027"], fr: ["Bonjour Test Traveller,", "Balade", "1er mai 2027"], es: ["Hola, Test Traveller:", "Paseo", "1 de mayo de 2027"] };
  for (const locale of LOCALES) {
    const { subject, text } = linkMessage(linkIn(locale));
    for (const words of [...expected[locale], `\n${URL}\n`]) assert.ok(text.includes(words), `${locale}: ${words}`);
    assert.doesNotMatch(subject + text, /[{}]/);
  }
});

test("the first name is only a start", () => {
  assert.equal(firstNameOf("  Anne-Marie  Test Traveller"), "Anne-Marie");
  assert.equal(firstNameOf(""), "");
});

const booking = (id: string, date: string, status: BookingDTO["status"] = "CONFIRMED") =>
  ({ id, status, date: `${date}T00:00:00.000Z` }) as BookingDTO;

test("only the travellers who left can be asked, the latest first", () => {
  const now = new Date("2027-05-15T22:00:00.000Z");
  const bookings = [
    booking("past", "2027-04-01"),
    booking("today", "2027-05-15"),
    booking("tomorrow", "2027-05-16"),
    booking("cancelled", "2027-04-02", "CANCELLED"),
    booking("pending", "2027-04-03", "PENDING"),
  ];
  assert.deepEqual(askableBookings(bookings, null, now).map(({ id }) => id), ["today", "past"]);
  assert.deepEqual(askableBookings(bookings, "tomorrow", now).map(({ id }) => id), ["tomorrow", "today", "past"]);
});
