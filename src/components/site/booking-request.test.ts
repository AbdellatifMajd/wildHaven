import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { bookableDays } from "@/modules/bookings/booking.rules";
import { createBookingSchema } from "@/modules/bookings/booking.schema";
import { createContactMessageSchema } from "@/modules/contact-messages/contact-message.schema";
import {
  EMPTY,
  invalidFields,
  keepDraft,
  peopleText,
  readDraft,
  sendRequest,
  toRequest,
  whatsappText,
  type BookingTrip,
  type RequestValues,
  type RequestWords,
} from "./booking-request";
import { getDictionary, LOCALES, type Locale } from "./i18n";
import { bookingWords } from "./i18n/booking";

const TREK: BookingTrip = {
  id: "trek-1",
  slug: "mount-toubkal-trek",
  title: "Mount Toubkal Trek",
  kind: "trek",
  length: "4 days",
  url: "https://site.test/treks/mount-toubkal-trek",
  formulas: [],
};
const RIDE: BookingTrip = {
  ...TREK,
  id: "ride-1",
  slug: "horse-riding",
  title: "Horse Riding",
  kind: "excursion",
  url: "https://site.test/excursions/horse-riding",
  formulas: [{ value: "2-hour ride", label: "Balade de deux heures" }],
};
const DAY = `${Number(bookableDays().first.slice(0, 4)) + 1}-05-12`;
const VALUES: RequestValues = {
  trip: TREK.slug,
  formula: "",
  date: DAY,
  adults: 2,
  children: 1,
  name: " Ana Test ",
  email: "ana@example.test",
  phone: "",
  note: "",
};

const wordsOf = (locale: Locale): RequestWords => {
  const dict = getDictionary(locale);
  const hello = { general: dict.whatsapp.hello, trip: dict.whatsapp.trip("{trip}", "{url}", "{details}") };
  return { ...bookingWords(locale).form, dateLocale: dict.dateLocale, hello };
};

/** Spaces that keep words together are ordinary ones for a reader. */
const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, " ");

test("only the name and the email are needed; the rest may stay open", () => {
  assert.deepEqual(invalidFields({ ...VALUES, date: "", phone: "", note: "" }, TREK), []);
  assert.deepEqual(invalidFields({ ...VALUES, name: " ", email: "" }, undefined), ["name", "email"]);
});

test("what is typed must be right, in the order of the form", () => {
  assert.deepEqual(invalidFields({ ...VALUES, date: "2020-01-01", email: "ana@", phone: "call me" }, RIDE), [
    "formula",
    "date",
    "email",
    "phone",
  ]);
  assert.deepEqual(invalidFields({ ...VALUES, formula: "2-hour ride" }, RIDE), []);
  // A browser without a date field gives what was typed.
  assert.deepEqual(invalidFields({ ...VALUES, date: "12/05" }, TREK), ["date"]);
});

test("the form never refuses what the server accepts", () => {
  const emails = ["a@b.co", "First.Last+trip@sub-domain.example.travel", "o'neil@example.ie", "x_y@example.museum"];
  const phones = ["+212 (0)6 12 34 56 78", "06.12.34.56.78", "0034600000000"];
  for (const email of emails) {
    const { body } = toRequest({ ...VALUES, email }, TREK, wordsOf("en"), "en");
    assert.equal(createBookingSchema.safeParse(body).success, true, email);
    assert.deepEqual(invalidFields({ ...VALUES, email }, TREK), [], email);
  }
  for (const phone of phones) {
    const { body } = toRequest({ ...VALUES, phone }, TREK, wordsOf("en"), "en");
    assert.equal(createBookingSchema.safeParse(body).success, true, phone);
    assert.deepEqual(invalidFields({ ...VALUES, phone }, TREK), [], phone);
  }
});

test("a trip on a chosen day is a booking, with the language of the page", () => {
  const { url, body } = toRequest({ ...VALUES, formula: "2-hour ride", note: " Vegetarian " }, RIDE, wordsOf("fr"), "fr");
  assert.equal(url, "/api/bookings");
  const stored = createBookingSchema.parse(body);
  assert.deepEqual(
    [stored.experienceId, stored.formula, stored.date.toISOString().slice(0, 10), stored.fullName, stored.phone, stored.message, stored.locale],
    ["ride-1", "2-hour ride", DAY, "Ana Test", "", "Vegetarian", "fr"],
  );
});

test("without a date, the request is a message that names the trip and says that the date is open", () => {
  const { url, body } = toRequest({ ...VALUES, date: "", note: "Two beginners" }, TREK, wordsOf("en"), "en");
  assert.equal(url, "/api/contact");
  const { message, locale, phone } = createContactMessageSchema.parse(body);
  assert.equal(message, `Mount Toubkal Trek\n${TREK.url}\nDate: not fixed yet\nPeople: 2 adults, 1 child\n\nTwo beginners`);
  assert.deepEqual([locale, phone], ["en", undefined]);
});

test("without a trip either, the server still accepts the message, in every language", () => {
  for (const locale of LOCALES) {
    const { body } = toRequest({ ...VALUES, trip: "", date: "" }, undefined, wordsOf(locale), locale);
    assert.equal(createContactMessageSchema.safeParse(body).success, true, locale);
  }
});

test("the WhatsApp message says the trip, its address, the date, the people and the language", () => {
  const values = { ...VALUES, formula: "2-hour ride", name: "Ana Test", phone: "+34 600 000 000", note: "Private" };
  const expected: Record<Locale, string[]> = {
    en: ["12 May", "2 adults, 1 child", "Language: English"],
    fr: ["12 mai", "2 adultes, 1 enfant", "Langue : français"],
    es: ["12 de mayo", "2 adultos, 1 niño", "Idioma: español"],
  };
  for (const locale of LOCALES) {
    const text = plain(whatsappText(values, RIDE, wordsOf(locale)));
    for (const part of ["Horse Riding (Balade de deux heures)", `\n${RIDE.url}\n`, ...expected[locale]]) {
      assert.ok(text.includes(part), `${locale}: ${part}\n${text}`);
    }
    // Nothing personal, and short enough for the address of a link.
    assert.ok(!/Ana|example|600|Private/.test(text), text);
    assert.ok(text.length < 500);
    assert.ok(!/[{}]/.test(text), text);
  }
});

test("the WhatsApp message leaves out what is not known", () => {
  const text = whatsappText({ ...VALUES, trip: "", date: "" }, undefined, wordsOf("en"));
  assert.equal(text, "Hello, I would like to ask about your treks and excursions.\nPeople: 2 adults, 1 child\nLanguage: English");
});

test("people are counted in words, one by one or together", () => {
  const words = bookingWords("fr").form;
  assert.equal(peopleText({ adults: 1, children: 0 }, words), "1 adulte");
  assert.equal(peopleText({ adults: 12, children: 2 }, words), "12 adultes, 2 enfants");
});

/** The storage of a browser tab, for one test. */
function withStorage(t: TestContext, storage: Pick<Storage, "getItem" | "setItem" | "removeItem">) {
  Object.defineProperty(globalThis, "sessionStorage", { value: storage, configurable: true });
  t.after(() => Reflect.deleteProperty(globalThis, "sessionStorage"));
}

test("what was typed comes back after a reload, without the trip, and goes away once it is sent", (t) => {
  const kept = new Map<string, string>();
  withStorage(t, {
    getItem: (key) => kept.get(key) ?? null,
    setItem: (key, value) => void kept.set(key, value),
    removeItem: (key) => void kept.delete(key),
  });
  assert.deepEqual(readDraft(), EMPTY);
  keepDraft({ ...VALUES, formula: "2-hour ride" });
  assert.deepEqual(readDraft(), { ...VALUES, trip: "", formula: "" });
  keepDraft(null);
  assert.deepEqual([readDraft(), kept.size], [EMPTY, 0]);
});

test("a browser that refuses to store, or a draft it cannot read, gives an empty form", (t) => {
  const refuse = () => {
    throw new Error("Storage is off");
  };
  withStorage(t, { getItem: refuse, setItem: refuse, removeItem: refuse });
  assert.doesNotThrow(() => keepDraft(VALUES));
  assert.deepEqual(readDraft(), EMPTY);
  withStorage(t, { getItem: () => "{half", setItem: refuse, removeItem: refuse });
  assert.deepEqual(readDraft(), EMPTY);
});

test("each answer of the server says what happens next", async (t) => {
  const send = (status: number, content?: object) => {
    t.mock.method(globalThis, "fetch", async () => new Response(content && JSON.stringify(content), { status }));
    return sendRequest("/api/bookings", {});
  };
  assert.deepEqual(await send(201, { data: { reference: "WH-1" } }), { reference: "WH-1" });
  assert.deepEqual(await send(429), { failure: "tooMany" });
  assert.deepEqual(await send(404), { invalid: ["trip"] });
  assert.deepEqual(await send(422, { error: { details: { fullName: ["…"], email: ["…"] } } }), { invalid: ["name", "email"] });
  assert.deepEqual(await send(500), { failure: "failed" });
});

test("a server that never answers does not keep the visitor waiting for ever", async (t) => {
  let patience: AbortSignal | null | undefined;
  t.mock.method(AbortSignal, "timeout", () => AbortSignal.abort());
  t.mock.method(globalThis, "fetch", async (_url: string, { signal }: RequestInit) => {
    patience = signal;
    signal?.throwIfAborted();
  });
  assert.deepEqual(await sendRequest("/api/bookings", {}), { failure: "offline" });
  assert.equal(patience?.aborted, true);
});
