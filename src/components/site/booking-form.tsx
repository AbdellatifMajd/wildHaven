"use client";

import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { createBookingSchema } from "@/modules/bookings/booking.schema";
import { createContactMessageSchema } from "@/modules/contact-messages/contact-message.schema";
import { telHref, whatsappNumbers, whatsappUrl } from "@/utils/phone";
import { HONEYPOT_FIELD } from "@/utils/honeypot";
import { getDictionary, type Dictionary, type Locale } from "./i18n";

export type BookingTrip = {
  id: string;
  slug: string;
  title: string;
  kind: "excursion" | "trek";
  /** "2 days", "5 options" */
  length: string;
  /** Choices of this trip: `value` (English) is stored with the booking, `label` is in the page's language. */
  formulas: readonly { value: string; label: string }[];
};

type Contacts = { email: string; phones: readonly string[]; whatsapp: string; whatsapp2: string };

type Values = {
  trip: string;
  /** Value of the chosen formula ("" while none is chosen, or for a trip without formulas). */
  formula: string;
  date: string;
  adults: number;
  children: number;
  name: string;
  email: string;
  phone: string;
  note: string;
};

type Field = keyof Values;
type Errors = Partial<Record<Field, string>>;

const MAX_PEOPLE = 15;

/** Order used to focus the first invalid field. */
const FIELDS: readonly Field[] = ["trip", "formula", "date", "adults", "children", "name", "email", "phone", "note"];

/** Error message of each field, in the dictionary's language. */
function fieldMessages(dict: Dictionary): Record<Field, string> {
  const { errors } = dict.booking;
  return { ...errors, adults: errors.adults(MAX_PEOPLE), children: errors.children(MAX_PEOPLE) };
}

/** Field names of the booking and contact APIs → form fields. */
const API_FIELDS: Record<string, Field> = {
  experienceId: "trip",
  formula: "formula",
  date: "date",
  adults: "adults",
  children: "children",
  fullName: "name",
  name: "name",
  email: "email",
  phone: "phone",
  message: "note",
};

function toErrors(fields: readonly PropertyKey[], messages: Record<Field, string>): Errors {
  const errors: Errors = {};
  for (const key of fields) {
    const field = API_FIELDS[String(key)];
    if (field) errors[field] ??= messages[field];
  }
  return errors;
}

/** The message shown under the form and sent on WhatsApp or by email, in the page's language. */
function buildMessage(dict: Dictionary, values: Values, trip?: BookingTrip) {
  const longDate = new Intl.DateTimeFormat(dict.dateLocale, { dateStyle: "long", timeZone: "UTC" });
  return dict.booking.message({
    adults: values.adults,
    children: values.children,
    trip: trip?.title,
    formula: trip?.formulas.find(({ value }) => value === values.formula)?.label,
    date: values.date ? longDate.format(new Date(values.date)) : undefined,
    name: values.name.trim(),
    note: values.note.trim(),
  });
}

/** Today as yyyy-mm-dd in the visitor's time zone (empty while prerendering). */
const localToday = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};
const noSubscription = () => () => {};

function Stepper({
  id,
  value,
  min,
  fewer,
  more,
  onChange,
  invalid,
}: {
  id: string;
  value: number;
  min: number;
  /** Labels of the − and + buttons: "Fewer adults", "More adults". */
  fewer: string;
  more: string;
  onChange: (value: number) => void;
  invalid: boolean;
}) {
  const clamp = (n: number) => Math.min(MAX_PEOPLE, Math.max(min, n));
  return (
    <div className="stepper">
      <button type="button" aria-label={fewer} onClick={() => onChange(clamp(value - 1))}>
        −
      </button>
      <input
        id={id}
        type="number"
        min={min}
        max={MAX_PEOPLE}
        inputMode="numeric"
        value={value}
        aria-invalid={invalid || undefined}
        aria-describedby={invalid ? `${id}-error` : undefined}
        onChange={(event) => onChange(clamp(Number.parseInt(event.target.value, 10) || min))}
      />
      <button type="button" aria-label={more} onClick={() => onChange(clamp(value + 1))}>
        +
      </button>
    </div>
  );
}

type Sent = { kind: "booking"; reference: string } | { kind: "question" };

export function BookingForm({
  trips,
  contacts,
  initial,
  locale,
}: {
  /** Titles in the page's language. */
  trips: readonly BookingTrip[];
  contacts: Contacts;
  /** Preselected trip (slug) and formula (1, 2…; 0: none). */
  initial: { trip: string; formula: number };
  locale: Locale;
}) {
  const dict = getDictionary(locale);
  const text = dict.booking;
  const messages = fieldMessages(dict);
  const uid = useId();
  const fieldId = (field: Field) => `${uid}-${field}`;
  const today = useSyncExternalStore(noSubscription, localToday, () => "");
  const doneRef = useRef<HTMLHeadingElement>(null);

  const [values, setValues] = useState<Values>(() => ({
    trip: trips.some((trip) => trip.slug === initial.trip) ? initial.trip : "",
    formula: trips.find((trip) => trip.slug === initial.trip)?.formulas[initial.formula - 1]?.value ?? "",
    date: "",
    adults: 2,
    children: 0,
    name: "",
    email: "",
    phone: "",
    note: "",
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const [sent, setSent] = useState<Sent | null>(null);

  const trip = trips.find((item) => item.slug === values.trip);
  const message = buildMessage(dict, values, trip);
  const subject = text.subject(trip?.title);

  const set = <K extends Field>(field: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const chooseTrip = (slug: string) => {
    set("trip", slug);
    // The formulas belong to the trip.
    set("formula", "");
  };

  const showErrors = (next: Errors) => {
    flushSync(() => setErrors(next));
    const first = FIELDS.find((field) => next[field]);
    if (first) document.getElementById(fieldId(first))?.focus();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    setFailure("");
    const trap = new FormData(event.currentTarget).get(HONEYPOT_FIELD) ?? "";

    // A chosen trip becomes a booking; "not sure yet" becomes a contact message.
    const request = trip
      ? {
          url: "/api/bookings",
          parsed: createBookingSchema.safeParse({
            experienceId: trip.id,
            formula: values.formula || undefined,
            date: values.date,
            adults: values.adults,
            children: values.children,
            fullName: values.name,
            email: values.email,
            phone: values.phone,
            message: values.note.trim() || undefined,
          }),
        }
      : {
          url: "/api/contact",
          parsed: createContactMessageSchema.safeParse({
            name: values.name,
            email: values.email,
            phone: values.phone.trim() || undefined,
            message,
          }),
        };

    const isFormulaMissing = !!trip && trip.formulas.length > 0 && !values.formula;
    if (!request.parsed.success || isFormulaMissing) {
      const invalid = request.parsed.error?.issues.map((issue) => issue.path[0] ?? "") ?? [];
      showErrors(toErrors(isFormulaMissing ? [...invalid, "formula"] : invalid, messages));
      return;
    }

    setSending(true);
    try {
      const response = await fetch(request.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...request.parsed.data, [HONEYPOT_FIELD]: trap }),
      });
      const body: unknown = await response.json().catch(() => null);

      if (response.ok) {
        const reference = (body as { data?: { reference?: string } } | null)?.data?.reference;
        flushSync(() => setSent(trip && reference ? { kind: "booking", reference } : { kind: "question" }));
        doneRef.current?.focus();
        return;
      }
      const details = (body as { error?: { details?: Record<string, unknown> } } | null)?.error?.details;
      if (response.status === 422 && details) {
        showErrors(toErrors(Object.keys(details), messages));
        return;
      }
      if (response.status === 429) {
        setFailure(text.tooMany);
        return;
      }
      setFailure(text.failed);
    } catch {
      setFailure(text.offline);
    } finally {
      setSending(false);
    }
  };

  const fieldProps = (field: Field) => ({
    id: fieldId(field),
    "aria-invalid": errors[field] ? true : undefined,
    "aria-describedby": errors[field] ? `${fieldId(field)}-error` : undefined,
  });

  const errorFor = (field: Field) =>
    errors[field] ? (
      <p id={`${fieldId(field)}-error`} className="field-error">
        {errors[field]}
      </p>
    ) : null;

  const excursions = trips.filter((item) => item.kind === "excursion");
  const treks = trips.filter((item) => item.kind === "trek");
  const option = (item: BookingTrip) => (
    <option key={item.slug} value={item.slug}>
      {item.title} ({item.length})
    </option>
  );

  return (
    <>
      {sent ? (
        <div className="sent" role="status">
          <h2 ref={doneRef} tabIndex={-1}>
            {text.thanks(values.name.trim())}
          </h2>
          {sent.kind === "booking" ? (
            <p>
              {text.sentBooking[0]}
              <strong>{sent.reference}</strong>
              {text.sentBooking[1]}
            </p>
          ) : (
            <p>{text.sentQuestion}</p>
          )}
        </div>
      ) : (
        <form id="booking" noValidate onSubmit={handleSubmit}>
          <label htmlFor={fieldId("trip")}>{text.trip}</label>
          <select {...fieldProps("trip")} value={values.trip} onChange={(event) => chooseTrip(event.target.value)}>
            <option value="">{text.notSure}</option>
            {excursions.length > 0 && <optgroup label={dict.trip.excursionList}>{excursions.map(option)}</optgroup>}
            {treks.length > 0 && <optgroup label={dict.trip.trekList}>{treks.map(option)}</optgroup>}
          </select>
          {errorFor("trip")}

          {trip && trip.formulas.length > 0 && (
            <>
              <label htmlFor={fieldId("formula")}>{text.formula}</label>
              <select
                {...fieldProps("formula")}
                value={values.formula}
                onChange={(event) => set("formula", event.target.value)}
              >
                <option value="">{text.chooseFormula}</option>
                {trip.formulas.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              {errorFor("formula")}
            </>
          )}

          <label htmlFor={fieldId("date")}>{text.date}</label>
          <input
            {...fieldProps("date")}
            type="date"
            min={today || undefined}
            value={values.date}
            onChange={(event) => set("date", event.target.value)}
          />
          {!trip && <p className="hint">{text.dateHint}</p>}
          {errorFor("date")}

          <div className="pair">
            <div>
              <label htmlFor={fieldId("adults")}>{text.adults}</label>
              <Stepper
                id={fieldId("adults")}
                value={values.adults}
                min={1}
                fewer={text.fewerAdults}
                more={text.moreAdults}
                invalid={Boolean(errors.adults)}
                onChange={(value) => set("adults", value)}
              />
              {errorFor("adults")}
            </div>
            <div>
              <label htmlFor={fieldId("children")}>{text.children}</label>
              <Stepper
                id={fieldId("children")}
                value={values.children}
                min={0}
                fewer={text.fewerChildren}
                more={text.moreChildren}
                invalid={Boolean(errors.children)}
                onChange={(value) => set("children", value)}
              />
              {errorFor("children")}
            </div>
          </div>

          <label htmlFor={fieldId("name")}>{text.name}</label>
          <input
            {...fieldProps("name")}
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
          />
          {errorFor("name")}

          <label htmlFor={fieldId("email")}>{text.email}</label>
          <input
            {...fieldProps("email")}
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => set("email", event.target.value)}
          />
          {errorFor("email")}

          <label htmlFor={fieldId("phone")}>
            {text.phone}
            {trip ? "" : text.optional}
          </label>
          <input
            {...fieldProps("phone")}
            type="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={(event) => set("phone", event.target.value)}
          />
          {errorFor("phone")}

          <label htmlFor={fieldId("note")}>{text.note}</label>
          <textarea
            {...fieldProps("note")}
            rows={4}
            maxLength={1000}
            value={values.note}
            onChange={(event) => set("note", event.target.value)}
          />
          {errorFor("note")}

          {/* Honeypot: hidden from people and screen readers, filled by simple bots. */}
          <div className="hp" aria-hidden="true">
            <label htmlFor={`${uid}-hp`}>{text.honeypot}</label>
            <input id={`${uid}-hp`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          {failure && (
            <p className="form-error" role="alert">
              {failure}
            </p>
          )}
          <div>
            <button className="pill pill-dark pill-lg" type="submit" disabled={sending}>
              {sending ? text.sending : trip ? text.sendBooking : text.sendQuestion}
            </button>
          </div>
        </form>
      )}

      {/* Once sent, the WhatsApp / email alternatives would only create a duplicate request. */}
      {!sent && (
        <div className="message">
          <h2>{text.yourMessage}</h2>
          <p aria-live="polite">{message}</p>
          <div className="message-actions">
            {whatsappNumbers(contacts.whatsapp, contacts.whatsapp2).map((number, _, numbers) => (
              <a key={number} className="pill pill-light" href={whatsappUrl(number, message)} target="_blank" rel="noopener">
                {text.sendWhatsapp}{numbers.length > 1 && " · " + number}
              </a>
            ))}
            {contacts.email && (
              <a
                className="pill pill-ghost"
                href={`mailto:${contacts.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
              >
                {text.sendEmail}
              </a>
            )}
          </div>
          {(contacts.email || contacts.phones.length > 0) && (
            <p className="small">
              {text.preferTalk}{" "}
              {contacts.email && (
                <>
                  {text.writeTo} <a href={`mailto:${contacts.email}`}>{contacts.email}</a>.{" "}
                </>
              )}
              {contacts.phones.length > 0 && (
                <>
                  {text.call}{" "}
                  {contacts.phones.map((phone, index) => (
                    <span key={phone}>
                      {index > 0 && dict.or}
                      <a href={telHref(phone)}>{phone}</a>
                    </span>
                  ))}
                  .
                </>
              )}
            </p>
          )}
        </div>
      )}
    </>
  );
}
