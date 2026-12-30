"use client";

import { useId, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { NAME_MAX } from "@/modules/bookings/booking.rules";
import { COUNTRY_MAX } from "@/modules/testimonials/testimonial.rules";
import { HONEYPOT_FIELD } from "@/utils/honeypot";
import { MAX_REQUEST_FILES_BYTES, revokePreview } from "@/utils/images";
import { Field } from "./booking-fields";
import type { Locale } from "./i18n/config";
import type { ReviewFormWords } from "./i18n/review-form";
import { fill } from "./journey/fill";
import { PhotoField, RatingField, type PickedPhoto } from "./review-fields";
import {
  EMPTY,
  excessOf,
  invalidFields,
  keepDraft,
  readDraft,
  sendReview,
  type CheckedField,
  type ReviewValues,
} from "./review-request";

type ReviewFormProps = {
  /** The personal link: only the page and the route that receives the review know it. */
  token: string;
  locale: Locale;
  words: ReviewFormWords;
  /** What the details are used for, above the button. */
  children: ReactNode;
  /** After the thanks, whatever the rating. */
  afterwards: ReactNode;
};

const neverChanges = () => () => {};

/** The form of the personal link. Drawn without what was typed before: the browser alone knows it, then the form is ready. */
export function ReviewForm(props: ReviewFormProps) {
  const isReady = useSyncExternalStore(neverChanges, () => true, () => false);
  return <Fields key={String(isReady)} {...props} isReady={isReady} />;
}

function Fields({ token, locale, words, children, afterwards, isReady }: ReviewFormProps & { isReady: boolean }) {
  const uid = useId();
  const idOf = (field: CheckedField | "country" | "photos") => `${uid}-${field}`;
  const thanksRef = useRef<HTMLHeadingElement>(null);
  const [values, setValues] = useState<ReviewValues>(() => (isReady ? readDraft(token) : EMPTY));
  const [photos, setPhotos] = useState<readonly PickedPhoto[]>([]);
  const [isPreparing, setIsPreparing] = useState(false);
  const [errors, setErrors] = useState<readonly CheckedField[]>([]);
  const [failure, setFailure] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const excess = excessOf(values.text);

  const set = (field: CheckedField | "country", changes: Partial<ReviewValues>) => {
    const next = { ...values, ...changes };
    setValues(next);
    keepDraft(token, next);
    setErrors((current) => current.filter((item) => item !== field));
  };

  const showErrors = (fields: readonly CheckedField[]) => {
    flushSync(() => setErrors(fields));
    document.getElementById(idOf(fields[0]))?.focus();
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending || isPreparing) return;
    setFailure("");
    const trap = String(new FormData(event.currentTarget).get(HONEYPOT_FIELD) ?? "");
    const invalid = invalidFields(values);
    if (invalid.length > 0) return showErrors(invalid);
    if (photos.reduce((total, { file }) => total + file.size, 0) > MAX_REQUEST_FILES_BYTES) {
      return setFailure(words.failures.tooHeavy);
    }

    setIsSending(true);
    const answer = await sendReview(token, values, photos.map(({ file }) => file), locale, trap);
    setIsSending(false);
    if (answer === "sent") {
      keepDraft(token, null);
      flushSync(() => setIsSent(true));
      thanksRef.current?.focus();
      for (const { preview } of photos) revokePreview(preview);
    } else if ("invalid" in answer) {
      showErrors(answer.invalid);
    } else {
      setFailure(words.failures[answer.failure]);
    }
  };

  /** The "next" key of a phone goes to the next field; without this it would send the form. */
  const goTo = (field: "country" | "agree") => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    document.getElementById(idOf(field))?.focus();
  };

  const errorOf = (field: CheckedField) => {
    if (field === "text" && excess > 0) return fill(words.errors.tooLong, { count: excess });
    return errors.includes(field) ? words.errors[field] : undefined;
  };
  const agreeError = errorOf("agree");

  if (isSent) {
    return (
      <div className="book-form">
        <div className="sent">
          <h2 ref={thanksRef} tabIndex={-1}>
            {fill(words.sent.thanks, { name: values.name.trim() })}
          </h2>
          <p>{words.sent.text}</p>
          <p>{words.sent.keep}</p>
          {afterwards}
        </div>
      </div>
    );
  }

  return (
    <div className="book-form" inert={!isReady}>
      <form className="review-form" noValidate onSubmit={(event) => void submit(event)}>
        <RatingField
          id={idOf("rating")}
          value={values.rating}
          onChange={(rating) => set("rating", { rating })}
          error={errorOf("rating")}
          words={words}
        />

        <Field id={idOf("text")} label={words.text} hint={words.textHint} error={errorOf("text")}>
          {(props) => (
            <textarea
              {...props}
              required
              rows={7}
              value={values.text}
              onChange={({ target }) => set("text", { text: target.value })}
            />
          )}
        </Field>

        <PhotoField
          id={idOf("photos")}
          photos={photos}
          onChange={setPhotos}
          isPreparing={isPreparing}
          onPreparing={setIsPreparing}
          words={words}
        />

        <Field id={idOf("name")} label={words.name} hint={words.nameHint} error={errorOf("name")}>
          {(props) => (
            <input
              {...props}
              type="text"
              required
              maxLength={NAME_MAX}
              autoComplete="given-name"
              autoCapitalize="words"
              enterKeyHint="next"
              value={values.name}
              onChange={({ target }) => set("name", { name: target.value })}
              onKeyDown={goTo("country")}
            />
          )}
        </Field>

        <Field id={idOf("country")} label={words.country} optional={words.optional}>
          {(props) => (
            <input
              {...props}
              type="text"
              maxLength={COUNTRY_MAX}
              autoComplete="country-name"
              autoCapitalize="words"
              enterKeyHint="next"
              value={values.country}
              onChange={({ target }) => set("country", { country: target.value })}
              onKeyDown={goTo("agree")}
            />
          )}
        </Field>

        {/* Hidden from people and screen readers, filled by simple robots. */}
        <div className="hp" aria-hidden="true">
          <label htmlFor={`${uid}-hp`}>{words.honeypot}</label>
          <input id={`${uid}-hp`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </div>

        <div className="field">
          <label className="agree">
            <input
              id={idOf("agree")}
              type="checkbox"
              required
              checked={values.isAgreed}
              aria-invalid={agreeError ? true : undefined}
              aria-describedby={agreeError ? `${idOf("agree")}-error` : undefined}
              onChange={({ target }) => set("agree", { isAgreed: target.checked })}
            />
            {words.agree}
          </label>
          {agreeError && (
            <p id={`${idOf("agree")}-error`} className="field-error">
              {agreeError}
            </p>
          )}
        </div>

        {children}
        {failure && (
          <p className="form-error" role="alert">
            {failure}
          </p>
        )}
        <div className="book-send">
          <button className="pill pill-dark" type="submit" aria-disabled={isSending || isPreparing}>
            {isSending ? words.sending : words.send}
          </button>
          <p className="hint" role="status">
            {isSending && photos.length > 0 && words.slow}
          </p>
        </div>
      </form>
    </div>
  );
}
