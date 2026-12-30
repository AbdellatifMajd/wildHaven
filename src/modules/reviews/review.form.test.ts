import assert from "node:assert/strict";
import { test } from "node:test";
import { HONEYPOT_FIELD } from "@/utils/honeypot";
import { readReviewForm } from "./review.form";

const PHOTO = new File([new Uint8Array(64)], "photo.jpg", { type: "image/jpeg" });

/** What the form of the site sends, with some changes. Null leaves a field out. */
function sent(changes: Record<string, string | null> = {}, photos: File[] = []) {
  const form = new FormData();
  const fields = {
    authorName: "Test Author", country: "", rating: "1", content: "First line\r\nSecond line of the tests", locale: "es", agreed: "yes",
    [HONEYPOT_FIELD]: "", ...changes,
  };
  for (const [name, value] of Object.entries(fields)) if (value !== null) form.append(name, value);
  for (const photo of photos) form.append("photos", photo);
  return form;
}

test("the fields of the form become a review, with its photos to write", () => {
  const { review, uploads } = readReviewForm(sent({}, [PHOTO, PHOTO]));
  assert.deepEqual(review, {
    authorName: "Test Author", country: undefined, rating: 1, content: "First line\nSecond line of the tests", locale: "es",
  });
  assert.equal(uploads.length, 2);
  for (const { url } of uploads) assert.match(url, /^\/uploads\/reviews\/[\w-]+\.webp$/);
});

test("without an agreement, a rating or enough words, nothing is accepted", () => {
  const refused: Record<string, string | null>[] = [
    { agreed: null }, { agreed: "no" }, { rating: null }, { rating: "" }, { rating: "6" }, { content: "Short" }, { authorName: "" },
  ];
  for (const changes of refused) assert.throws(() => readReviewForm(sent(changes)), { name: "ZodError" }, JSON.stringify(changes));
});

test("three photos at most, and only photos", () => {
  assert.equal(readReviewForm(sent({}, [PHOTO, PHOTO, PHOTO])).uploads.length, 3);
  assert.throws(() => readReviewForm(sent({}, [PHOTO, PHOTO, PHOTO, PHOTO])), { name: "ZodError" });
  assert.throws(() => readReviewForm(sent({}, [new File(["<svg/>"], "drawing.svg", { type: "image/svg+xml" })])), { name: "ZodError" });
});

test("a robot that fills the hidden field is refused", () => {
  assert.throws(() => readReviewForm(sent({ [HONEYPOT_FIELD]: "http://spam.example" })), { status: 400 });
});

test("an unknown language is left out rather than refused", () => {
  assert.equal(readReviewForm(sent({ locale: "de" })).review.locale, undefined);
});
