"use client";

import { useId, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { createBookingSchema } from "@/modules/bookings/booking.schema";
import { createContactMessageSchema } from "@/modules/contact-messages/contact-message.schema";
import { telHref, whatsappUrl } from "@/utils/phone";
import { HONEYPOT_FIELD } from "@/utils/honeypot";
import type { PricingTier } from "@/modules/experiences/experience.schema";
import { CHILDREN_DISCOUNT } from "./content";
import { formatDays, formatPrice } from "./format";

export type BookingTrip = {
  id: string;
  slug: string;
  title: string;
  days: number;
  kind: "excursion" | "trek";
  pricing: readonly PricingTier[];
  priceFrom: number;
  childrenDiscount: boolean;
};

type Contacts = { email: string; phones: readonly string[]; whatsapp: string };

type Values = {
  trip: string;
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
const FIELDS: readonly Field[] = ["trip", "date", "adults", "children", "name", "email", "phone", "note"];

const MESSAGES: Record<Field, string> = {
  trip: "Please choose a trip.",
  date: "Please choose a date, today or later.",
  adults: `Please choose between 1 and ${MAX_PEOPLE} adults.`,
  children: `Please choose between 0 and ${MAX_PEOPLE} children.`,
  name: "Please write your name.",
  email: "Please write a valid email address.",
  phone: "Please write a phone number we can call (6 to 20 characters).",
  note: "Your message is too long (1,000 characters at most).",
};

/** Field names of the booking and contact APIs → form fields. */
const API_FIELDS: Record<string, Field> = {
  experienceId: "trip",
  date: "date",
  adults: "adults",
  children: "children",
  fullName: "name",
  name: "name",
  email: "email",
  phone: "phone",
  message: "note",
};

function toErrors(fields: readonly PropertyKey[]): Errors {
  const errors: Errors = {};
  for (const key of fields) {
    const field = API_FIELDS[String(key)];
    if (field) errors[field] ??= MESSAGES[field];
  }
  return errors;
}

const longDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

function buildMessage(values: Values, tripTitle?: string) {
  const total = values.adults + values.children;
  const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const who =
    values.children > 0
      ? `${total} people (${plural(values.adults, "adult", "adults")} and ${plural(values.children, "child", "children")})`
      : plural(total, "person", "people");
  const name = values.name.trim();
  const note = values.note.trim();
  return (
    `Hello, we are ${who} and we are interested in ${tripTitle ? `"${tripTitle}"` : "a trip"} from Ouirgane. ` +
    (values.date ? `We would like to come on ${longDate.format(new Date(values.date))}.` : "We have not fixed our dates yet.") +
    " Can you help us plan it?" +
    (name ? ` My name is ${name}.` : "") +
    (note ? `\n\n${note}` : "")
  );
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
  label,
  onChange,
  invalid,
}: {
  id: string;
  value: number;
  min: number;
  label: string;
  onChange: (value: number) => void;
  invalid: boolean;
}) {
  const clamp = (n: number) => Math.min(MAX_PEOPLE, Math.max(min, n));
  return (
    <div className="stepper">
      <button type="button" aria-label={`Fewer ${label}`} onClick={() => onChange(clamp(value - 1))}>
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
      <button type="button" aria-label={`More ${label}`} onClick={() => onChange(clamp(value + 1))}>
        +
      </button>
    </div>
  );
}

/**
 * Price for the chosen trip and group, from its price tiers (the same table as the
 * trip card). Children rules are only named, since the form does not ask ages.
 */
function PriceEstimate({ trip, adults, kids }: { trip: BookingTrip; adults: number; kids: number }) {
  const people = adults + kids;
  const tier = trip.pricing.find((item) => people >= item.minPeople && people <= item.maxPeople);
  const largest = Math.max(0, ...trip.pricing.map((item) => item.maxPeople));
  const childNote = kids > 0 && trip.childrenDiscount;

  let line;
  if (trip.pricing.length === 0) {
    line = (
      <>
        From <strong>{formatPrice(trip.priceFrom)}</strong> per person.
      </>
    );
  } else if (!tier) {
    line =
      people > largest
        ? `For more than ${largest} people, we will send you a price.`
        : `For ${people} ${people === 1 ? "person" : "people"}, we will send you a price.`;
  } else if (people === 1) {
    line = (
      <>
        <strong>{formatPrice(tier.price)}</strong> on your own.
      </>
    );
  } else {
    const payers = childNote ? adults : people;
    line = (
      <>
        <strong>{formatPrice(tier.price)}</strong> per person for a group of {people}, so{" "}
        <strong>{formatPrice(tier.price * payers)}</strong> {childNote ? `for ${payers === 1 ? "the adult" : `the ${payers} adults`}` : "in total"}.
      </>
    );
  }

  return (
    <div className="estimate" aria-live="polite">
      <p className="estimate-title">Price</p>
      <p>{line}</p>
      {childNote && <p>Children: {CHILDREN_DISCOUNT.charAt(0).toLowerCase() + CHILDREN_DISCOUNT.slice(1)}</p>}
      <p className="small">This is an estimate. We confirm the price when we reply.</p>
    </div>
  );
}

type Sent = { kind: "booking"; reference: string } | { kind: "question" };

export function BookingForm({
  trips,
  contacts,
  initialTrip = "",
}: {
  trips: readonly BookingTrip[];
  contacts: Contacts;
  initialTrip?: string;
}) {
  const uid = useId();
  const fieldId = (field: Field) => `${uid}-${field}`;
  const today = useSyncExternalStore(noSubscription, localToday, () => "");
  const doneRef = useRef<HTMLHeadingElement>(null);

  const [values, setValues] = useState<Values>(() => ({
    trip: trips.some((trip) => trip.slug === initialTrip) ? initialTrip : "",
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
  const message = buildMessage(values, trip?.title);
  const subject = trip ? `Booking request: ${trip.title}` : "Booking request";

  const set = <K extends Field>(field: K, value: Values[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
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

    if (!request.parsed.success) {
      showErrors(toErrors(request.parsed.error.issues.map((issue) => issue.path[0] ?? "")));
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
        showErrors(toErrors(Object.keys(details)));
        return;
      }
      if (response.status === 429) {
        setFailure("You sent several requests in a short time. Please wait a few minutes, or send it on WhatsApp or by email.");
        return;
      }
      setFailure("Sorry, we could not send your request. Please try again, or send it on WhatsApp or by email.");
    } catch {
      setFailure("Sorry, we could not send your request. Please check your connection and try again.");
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
      {item.title} ({formatDays(item.days)})
    </option>
  );

  return (
    <>
      {sent ? (
        <div className="sent" role="status">
          <h2 ref={doneRef} tabIndex={-1}>
            Thank you{values.name.trim() ? `, ${values.name.trim()}` : ""}
          </h2>
          {sent.kind === "booking" ? (
            <p>
              We have your booking request. Your reference is <strong>{sent.reference}</strong>. We will contact you
              by email or phone to confirm it.
            </p>
          ) : (
            <p>We have your message. We will reply by email to help you plan your trip.</p>
          )}
        </div>
      ) : (
        <form id="booking" noValidate onSubmit={handleSubmit}>
          <label htmlFor={fieldId("trip")}>Which trip?</label>
          <select {...fieldProps("trip")} value={values.trip} onChange={(event) => set("trip", event.target.value)}>
            <option value="">I am not sure yet</option>
            {excursions.length > 0 && <optgroup label="Day excursions">{excursions.map(option)}</optgroup>}
            {treks.length > 0 && <optgroup label="Treks and tours">{treks.map(option)}</optgroup>}
          </select>
          {errorFor("trip")}

          <label htmlFor={fieldId("date")}>When?</label>
          <input
            {...fieldProps("date")}
            type="date"
            min={today || undefined}
            value={values.date}
            onChange={(event) => set("date", event.target.value)}
          />
          {!trip && <p className="hint">Not fixed yet? You can leave it empty.</p>}
          {errorFor("date")}

          <div className="pair">
            <div>
              <label htmlFor={fieldId("adults")}>Adults</label>
              <Stepper
                id={fieldId("adults")}
                value={values.adults}
                min={1}
                label="adults"
                invalid={Boolean(errors.adults)}
                onChange={(value) => set("adults", value)}
              />
              {errorFor("adults")}
            </div>
            <div>
              <label htmlFor={fieldId("children")}>Children</label>
              <Stepper
                id={fieldId("children")}
                value={values.children}
                min={0}
                label="children"
                invalid={Boolean(errors.children)}
                onChange={(value) => set("children", value)}
              />
              {errorFor("children")}
            </div>
          </div>
          {trip && <PriceEstimate trip={trip} adults={values.adults} kids={values.children} />}

          <label htmlFor={fieldId("name")}>Your name</label>
          <input
            {...fieldProps("name")}
            type="text"
            autoComplete="name"
            value={values.name}
            onChange={(event) => set("name", event.target.value)}
          />
          {errorFor("name")}

          <label htmlFor={fieldId("email")}>Email</label>
          <input
            {...fieldProps("email")}
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => set("email", event.target.value)}
          />
          {errorFor("email")}

          <label htmlFor={fieldId("phone")}>Phone{trip ? "" : " (optional)"}</label>
          <input
            {...fieldProps("phone")}
            type="tel"
            autoComplete="tel"
            value={values.phone}
            onChange={(event) => set("phone", event.target.value)}
          />
          {errorFor("phone")}

          <label htmlFor={fieldId("note")}>Anything else? (optional)</label>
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
            <label htmlFor={`${uid}-hp`}>Leave this field empty</label>
            <input id={`${uid}-hp`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
          </div>

          {failure && (
            <p className="form-error" role="alert">
              {failure}
            </p>
          )}
          <div>
            <button className="pill pill-dark pill-lg" type="submit" disabled={sending}>
              {sending ? "Sending…" : trip ? "Send booking request" : "Send my question"}
            </button>
          </div>
        </form>
      )}

      {/* Once sent, the WhatsApp / email alternatives would only create a duplicate request. */}
      {!sent && (
        <div className="message">
          <h2>Your message</h2>
          <p aria-live="polite">{message}</p>
          <div className="message-actions">
            {contacts.whatsapp && (
              <a className="pill pill-light" href={whatsappUrl(contacts.whatsapp, message)} target="_blank" rel="noopener">
                Send on WhatsApp
              </a>
            )}
            {contacts.email && (
              <a
                className="pill pill-ghost"
                href={`mailto:${contacts.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`}
              >
                Send by email
              </a>
            )}
          </div>
          {(contacts.email || contacts.phones.length > 0) && (
            <p className="small">
              Prefer to talk? {contacts.email && <>Write to <a href={`mailto:${contacts.email}`}>{contacts.email}</a>. </>}
              {contacts.phones.length > 0 && (
                <>
                  Call{" "}
                  {contacts.phones.map((phone, index) => (
                    <span key={phone}>
                      {index > 0 && " or "}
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
