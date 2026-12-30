"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";
import { bookableDays, EMAIL_MAX, NAME_MAX, NOTE_MAX } from "@/modules/bookings/booking.rules";
import { HONEYPOT_FIELD } from "@/utils/honeypot";
import { whatsappUrl } from "@/utils/phone";
import { useBookingSearch, writeBookingSearch } from "./booking-address";
import { Choice, Field, PeopleCounter } from "./booking-fields";
import { BookingRecap } from "./booking-recap";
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
  type CheckedField,
  type RequestValues,
  type RequestWords,
} from "./booking-request";
import type { FormWords } from "./i18n/booking";
import type { Locale } from "./i18n/config";
import { Icon } from "./icon";

type FormProps = {
  /** Trips on offer, named in the page's language. */
  trips: readonly BookingTrip[];
  /** Names of the two lists of trips. */
  groups: Record<BookingTrip["kind"], string>;
  words: RequestWords;
  /** WhatsApp numbers of the dashboard. */
  whatsapp: readonly string[];
  locale: Locale;
  /** What the details are used for, above the button. */
  children: ReactNode;
};

/** The trip and the option of the address: /book?trip=<slug>&formula=2. Null: not known yet. */
type Start = { trip: string | null; formula: string | null } | null;

/** The request form, with the trip of the address chosen. Until it is known, the fields are in their place, and wait. */
export function BookingForm(props: FormProps) {
  const search = useBookingSearch();
  if (search === null) return <RequestForm {...props} start={null} />;
  const address = new URLSearchParams(search);
  // With its own key, the form replaces the one that waits: a trip with options has one more field, and
  // the browser would count the fields under it as moved.
  return <RequestForm key="ready" {...props} start={{ trip: address.get("trip"), formula: address.get("formula") }} />;
}

/** The choice of an address among the trips on offer. */
function choiceOf(trips: readonly BookingTrip[], start: Start) {
  const trip = trips.find(({ slug }) => slug === start?.trip);
  return { trip: trip?.slug ?? "", formula: trip?.formulas[Number(start?.formula) - 1]?.value ?? "" };
}

const neverChanges = () => () => {};

/** The second way to send: WhatsApp opens with the same request, written. */
function OnWhatsapp({ numbers, text, words }: { numbers: readonly string[]; text: string; words: FormWords }) {
  if (numbers.length === 0) return null;
  const isAlone = numbers.length === 1;
  return (
    <p className="book-whatsapp">
      {!isAlone && <span>{words.whatsappNumbers}</span>}
      {numbers.map((number) => (
        <a key={number} className="more" href={whatsappUrl(number, text)} target="_blank" rel="noopener">
          <Icon name="whatsapp" />
          {isAlone ? words.whatsapp : number}
        </a>
      ))}
    </p>
  );
}

function RequestForm({ trips, groups, words, whatsapp, locale, children, start }: FormProps & { start: Start }) {
  const uid = useId();
  const idOf = (field: keyof RequestValues) => `${uid}-${field}`;
  const titleRef = useRef<HTMLHeadingElement>(null);
  // The day is the one of the visit, not the one when the static page was made.
  const today = useSyncExternalStore(neverChanges, () => bookableDays().first, () => "");
  const days = today ? bookableDays(new Date(`${today}T12:00:00Z`)) : undefined;

  const choice = choiceOf(trips, start);
  const [values, setValues] = useState<RequestValues>(() => ({ ...(start ? readDraft() : EMPTY), ...choice }));
  const [errors, setErrors] = useState<readonly CheckedField[]>([]);
  const [failure, setFailure] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sent, setSent] = useState<{ values: RequestValues; reference?: string } | null>(null);

  // The page stays in memory when the visitor leaves it: back from another trip, the form takes that
  // one and keeps what was typed.
  const address = `${choice.trip} ${choice.formula}`;
  const [lastAddress, setLastAddress] = useState(address);
  if (address !== lastAddress) {
    setLastAddress(address);
    setValues({ ...values, ...choice });
  }
  // What was sent is said once.
  useEffect(() => () => setSent(null), []);

  const trip = trips.find(({ slug }) => slug === values.trip);

  const set = (changes: Partial<RequestValues>) => {
    const next = { ...values, ...changes };
    setValues(next);
    keepDraft(next);
    setErrors((current) => current.filter((field) => !(field in changes)));
  };

  const choose = (slug: string, formula = "") => {
    set({ trip: slug, formula });
    const position = trips.find((item) => item.slug === slug)?.formulas.findIndex(({ value }) => value === formula) ?? -1;
    writeBookingSearch({ ...(slug && { trip: slug }), ...(position >= 0 && { formula: String(position + 1) }) });
  };

  const focusOn = (field: keyof RequestValues) => document.getElementById(idOf(field))?.focus();

  const showErrors = (fields: readonly CheckedField[]) => {
    flushSync(() => setErrors(fields));
    focusOn(fields[0]);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSending) return;
    setFailure("");
    const trap = new FormData(event.currentTarget).get(HONEYPOT_FIELD) ?? "";
    const invalid = invalidFields(values, trip);
    if (invalid.length > 0) {
      showErrors(invalid);
      return;
    }

    setIsSending(true);
    const { url, body } = toRequest(values, trip, words, locale);
    const answer = await sendRequest(url, { ...body, [HONEYPOT_FIELD]: trap });
    setIsSending(false);
    if ("invalid" in answer) {
      showErrors(answer.invalid);
    } else if ("failure" in answer) {
      setFailure(words.failures[answer.failure]);
    } else {
      keepDraft(null);
      flushSync(() => {
        setSent({ values, reference: answer.reference });
        // Ready for another request by the same person.
        setValues({ ...values, date: "", note: "" });
      });
      // The form was longer than what replaces it: the browser alone may leave the title above the screen.
      titleRef.current?.focus({ preventScroll: true });
      titleRef.current?.scrollIntoView({ block: "center", behavior: "instant" });
    }
  };

  /** The "next" key of a phone goes to the next field; without this it would send the form. */
  const goTo = (field: keyof RequestValues) => (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    focusOn(field);
  };

  const field = (name: keyof RequestValues) => {
    const wrong = errors.find((item) => item === name);
    return { id: idOf(name), label: words[name], error: wrong && words.errors[wrong] };
  };

  const group = (kind: BookingTrip["kind"]) => {
    const items = trips.filter((item) => item.kind === kind);
    if (items.length === 0) return null;
    return (
      <optgroup label={groups[kind]}>
        {items.map(({ slug, title, length }) => (
          <option key={slug} value={slug}>
            {title} ({length})
          </option>
        ))}
      </optgroup>
    );
  };

  if (sent) {
    return (
      <div className="book-form">
        <BookingRecap
          {...sent}
          trip={trips.find(({ slug }) => slug === sent.values.trip)}
          words={words}
          titleRef={titleRef}
          onAgain={() => {
            flushSync(() => setSent(null));
            focusOn("trip");
          }}
        />
      </div>
    );
  }

  const people = peopleText(values, words);
  return (
    <div className="book-form" inert={!start}>
      <form id="booking" noValidate onSubmit={submit}>
        <Field {...field("trip")}>
          {(props) => (
            <Choice
              {...props}
              text={trip?.title ?? (start ? words.notSure : "\u00a0")}
              detail={trip?.length ?? (start ? words.helpToChoose : "\u00a0")}
              value={values.trip}
              onChange={(event) => choose(event.target.value)}
            >
              <option value="">{words.notSure}</option>
              {group("trek")}
              {group("excursion")}
            </Choice>
          )}
        </Field>

        {trip && trip.formulas.length > 0 && (
          <Field {...field("formula")}>
            {(props) => (
              <Choice
                {...props}
                required
                text={trip.formulas.find(({ value }) => value === values.formula)?.label ?? words.chooseFormula}
                value={values.formula}
                onChange={(event) => choose(trip.slug, event.target.value)}
              >
                <option value="">{words.chooseFormula}</option>
                {trip.formulas.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Choice>
            )}
          </Field>
        )}

        <Field {...field("date")} hint={words.dateHint}>
          {(props) => (
            <input
              {...props}
              type="date"
              min={days?.first}
              max={days?.last}
              value={values.date}
              onChange={(event) => set({ date: event.target.value })}
            />
          )}
        </Field>

        <div className="pair">
          <Field {...field("adults")}>
            {({ id }) => (
              <PeopleCounter
                id={id}
                value={values.adults}
                min={1}
                text={people}
                fewer={words.fewerAdults}
                more={words.moreAdults}
                onChange={(adults) => set({ adults })}
                onKeyDown={goTo("children")}
              />
            )}
          </Field>
          <Field {...field("children")}>
            {({ id }) => (
              <PeopleCounter
                id={id}
                value={values.children}
                min={0}
                text={people}
                fewer={words.fewerChildren}
                more={words.moreChildren}
                onChange={(count) => set({ children: count })}
                onKeyDown={goTo("name")}
              />
            )}
          </Field>
        </div>

        <Field {...field("name")}>
          {(props) => (
            <input
              {...props}
              type="text"
              required
              maxLength={NAME_MAX}
              autoComplete="name"
              autoCapitalize="words"
              enterKeyHint="next"
              value={values.name}
              onChange={(event) => set({ name: event.target.value })}
              onKeyDown={goTo("email")}
            />
          )}
        </Field>

        <Field {...field("email")}>
          {(props) => (
            <input
              {...props}
              type="email"
              required
              maxLength={EMAIL_MAX}
              autoComplete="email"
              enterKeyHint="next"
              value={values.email}
              onChange={(event) => set({ email: event.target.value })}
              onKeyDown={goTo("phone")}
            />
          )}
        </Field>

        <Field {...field("phone")} optional={words.optional} hint={words.phoneHint}>
          {(props) => (
            <input
              {...props}
              type="tel"
              maxLength={40}
              autoComplete="tel"
              enterKeyHint="send"
              value={values.phone}
              onChange={(event) => set({ phone: event.target.value })}
            />
          )}
        </Field>

        <Field {...field("note")} optional={words.optional}>
          {(props) => (
            <textarea
              {...props}
              rows={3}
              maxLength={NOTE_MAX}
              value={values.note}
              onChange={(event) => set({ note: event.target.value })}
            />
          )}
        </Field>

        {/* Hidden from people and screen readers, filled by simple robots. */}
        <div className="hp" aria-hidden="true">
          <label htmlFor={`${uid}-hp`}>{words.honeypot}</label>
          <input id={`${uid}-hp`} name={HONEYPOT_FIELD} type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </div>

        {children}
        {failure && (
          <p className="form-error" role="alert">
            {failure}
          </p>
        )}
        <div className="book-send">
          <button className="pill pill-dark" type="submit" aria-disabled={isSending}>
            {isSending ? words.sending : words.send}
          </button>
          <OnWhatsapp numbers={whatsapp} text={whatsappText(values, trip, words)} words={words} />
        </div>
      </form>
    </div>
  );
}
