import assert from "node:assert/strict";
import { test } from "node:test";
import { LOCALES } from "@/components/site/i18n/config";
import type { BookingDTO } from "@/types/entities";
import { ANSWER_KINDS, answerLocale, bookingAnswer, mailtoUrl, messageAnswer } from "./answer";

const BOOKING: BookingDTO = {
  id: "b1",
  reference: "WH-270101-AB12",
  date: "2027-05-15T00:00:00.000Z",
  adults: 2,
  children: 1,
  fullName: "Test Visitor",
  email: "visitor@example.test",
  phone: "+33 6 00 00 00 00",
  message: null,
  status: "PENDING",
  experienceId: "e1",
  createdAt: "2027-01-01T10:00:00.000Z",
  updatedAt: "2027-01-01T10:00:00.000Z",
  formula: "2 hours",
  locale: "fr",
  teamNote: "Called on Monday",
  experience: {
    type: "EXCURSION",
    names: {
      en: { title: "Ride", formula: "2 hours" },
      fr: { title: "Balade", formula: "2 heures" },
      es: { title: "Paseo", formula: "2 horas" },
    },
  },
};

/** Node writes "Saturday 15 May" or "Saturday, 15 May", according to its version. */
const lines = (text: string) => text.replaceAll("\u00A0", " ").replace("Saturday, ", "Saturday ").split("\n");

test("a confirmed booking, in the three languages", () => {
  assert.deepEqual(lines(bookingAnswer(BOOKING, "confirmed", "en").text), [
    "Hello Test Visitor,",
    "",
    "This is Wild Haven. Your booking is confirmed.",
    "",
    "Trip: Ride",
    "Option: 2 hours",
    "Date: Saturday 15 May 2027",
    "People: 2 adults, 1 child",
    "Reference: WH-270101-AB12",
    "",
    "If your plans change or if you have a question, just reply to this message.",
  ]);
  assert.deepEqual(lines(bookingAnswer(BOOKING, "confirmed", "fr").text).slice(4, 9), [
    "Trek ou excursion : Balade",
    "Formule : 2 heures",
    "Date : samedi 15 mai 2027",
    "Personnes : 2 adultes, 1 enfant",
    "Référence : WH-270101-AB12",
  ]);
  assert.deepEqual(lines(bookingAnswer(BOOKING, "confirmed", "es").text).slice(4, 9), [
    "Ruta o excursión: Paseo",
    "Opción: 2 horas",
    "Fecha: sábado, 15 de mayo de 2027",
    "Personas: 2 adultos, 1 niño",
    "Referencia: WH-270101-AB12",
  ]);
});

test("a trip without options has no line for them", () => {
  const names = { title: "Ride", formula: null };
  const booking = { ...BOOKING, formula: null, experience: { ...BOOKING.experience, names: { en: names, fr: names, es: names } } };
  assert.ok(!bookingAnswer(booking, "confirmed", "en").text.includes("Option"));
});

test("a question ends where it is typed", () => {
  for (const locale of LOCALES) assert.match(bookingAnswer(BOOKING, "question", locale).text, /: $/);
});

test("no answer shows the note of the team, or a word that was not replaced", () => {
  for (const locale of LOCALES) {
    for (const kind of ANSWER_KINDS) {
      const { subject, text } = bookingAnswer(BOOKING, kind, locale);
      assert.ok(!text.includes("Called on Monday"));
      assert.doesNotMatch(subject + text, /[{}]|undefined|null/);
    }
  }
});

test("an answer to a message greets, thanks, and leaves the rest to the team", () => {
  assert.equal(
    messageAnswer({ name: "Test Visitor" }, "es").text,
    "Hola, Test Visitor:\n\nSomos Wild Haven. Gracias por tu mensaje.\n\n",
  );
});

test("the mail opens with its subject and its lines", () => {
  const url = mailtoUrl("a&b+c@example.test", { subject: "Été ?", text: "One\nTwo & three" });
  assert.equal(url, "mailto:a%26b%2Bc@example.test?subject=%C3%89t%C3%A9%20%3F&body=One%0D%0ATwo%20%26%20three");
});

test("a request without a language is answered in English", () => {
  assert.equal(answerLocale("fr"), "fr");
  assert.equal(answerLocale(null), "en");
  assert.equal(answerLocale("de"), "en");
});
