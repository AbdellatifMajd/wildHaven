import assert from "node:assert/strict";
import { test } from "node:test";
import { isInternational, isPhone, PHONE_MAX, telHref, tidyPhone, whatsappNumbers, whatsappUrl } from "./phone";

test("a WhatsApp link holds the international number alone, however it is written", () => {
  for (const written of [
    "+212 677 826 045",
    "+212 (0)677 826 045",
    "+212 (0) 677-826-045",
    "00212 677 826 045",
    "+212 0677 826 045",
    " +212.677.826.045 ",
  ]) {
    assert.equal(whatsappUrl(written), "https://wa.me/212677826045", written);
  }
  assert.equal(whatsappUrl("+33 (0)6 39 98 00 00"), "https://wa.me/33639980000");
  assert.equal(whatsappUrl("+44 07700 900123"), "https://wa.me/447700900123");
});

test("a zero that belongs to the number stays", () => {
  assert.equal(whatsappUrl("+39 06 6988 0000"), "https://wa.me/390669880000");
  assert.equal(whatsappUrl("+1 202 555 0100"), "https://wa.me/12025550100");
});

test("the message of a link keeps its lines, accents and signs", () => {
  const text = "Bonjour, « Été & hiver » ?\nhttps://site.test/fr/treks/a?b=1#c";
  assert.equal(new URL(whatsappUrl("+212 677 826 045", text)).searchParams.get("text"), text);
});

test("a call uses the same number; a national number is dialled as it is written", () => {
  assert.equal(telHref("+212 (0)672 470 231"), "tel:+212672470231");
  assert.equal(telHref("06 72 47 02 31"), "tel:0672470231");
});

test("only a number with its country code can be opened by WhatsApp", () => {
  assert.equal(isInternational("+34 600 000 000"), true);
  assert.equal(isInternational("0034 600 000 000"), true);
  assert.equal(isInternational("0672 470 231"), false);
});

test("the two numbers of the settings are shown once when they are the same", () => {
  assert.deepEqual(whatsappNumbers("+212 677 826 045", "+212 (0)677826045"), ["+212 677 826 045"]);
  assert.deepEqual(whatsappNumbers("+212 677 826 045", "+212 600 000 000"), ["+212 677 826 045", "+212 600 000 000"]);
  assert.deepEqual(whatsappNumbers("", null), []);
});

test("a phone number is accepted in the usual writings, and nothing else is", () => {
  for (const phone of ["+212 (0)6 12 34 56 78", "06.12.34.56.78", "+44 7700-900123", "0034 600/000/000"]) {
    assert.equal(isPhone(phone), true, phone);
  }
  for (const text of ["", "12345", "call me", "+212 612 345 678 or email", "1234567890123456"]) {
    assert.equal(isPhone(text), false, text);
  }
});

test("a number always fits its column, and still opens the same line", () => {
  assert.equal(tidyPhone("  +34  600 000 000 "), "+34 600 000 000");
  const long = "+212 (0)6 12 - 34 - 56 - 78";
  assert.equal(tidyPhone(long), "+212612345678");
  assert.ok(tidyPhone("+123456789012345 - -").length <= PHONE_MAX);
});
