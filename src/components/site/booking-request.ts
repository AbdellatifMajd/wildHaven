import { isBookable, isName, looksLikeEmail } from "@/modules/bookings/booking.rules";
import { isPhone } from "@/utils/phone";
import type { FormWords } from "./i18n/booking";
import type { Locale } from "./i18n/config";
import { frenchDate } from "./i18n/typography";
import { fill } from "./journey/fill";

/** What the request form checks, writes and sends, apart from the screen (./booking-form.tsx). */

export type BookingTrip = {
  id: string;
  slug: string;
  title: string;
  kind: "excursion" | "trek";
  /** "2 days", "5 options" */
  length: string;
  /** Address of its page, for the messages. */
  url: string;
  /** Options of this trip: `value` (English) is stored with the booking, `label` is in the page's language. */
  formulas: readonly { value: string; label: string }[];
};

/** As typed. `trip`: its slug, "" while none is chosen. `date`: "2027-05-12", "" while it is open. */
export type RequestValues = {
  trip: string;
  formula: string;
  date: string;
  adults: number;
  children: number;
  name: string;
  email: string;
  phone: string;
  note: string;
};
export const EMPTY: RequestValues = {
  trip: "",
  formula: "",
  date: "",
  adults: 2,
  children: 0,
  name: "",
  email: "",
  phone: "",
  note: "",
};
/** The fields that can be wrong: each one has its message. */
export type CheckedField = keyof FormWords["errors"];

/** Words of the page, and how it writes its dates. `hello`: first lines of the WhatsApp message. */
export type RequestWords = FormWords & {
  dateLocale: string;
  hello: { general: string; trip: string };
};

/** Fields to correct, in the order of the form. The server has the last word. */
export function invalidFields(values: RequestValues, trip?: BookingTrip): CheckedField[] {
  const isMissingFormula = !!trip && trip.formulas.length > 0 && !trip.formulas.some(({ value }) => value === values.formula);
  const checks: [CheckedField, boolean][] = [
    ["formula", !isMissingFormula],
    ["date", !values.date || isBookable(values.date)],
    ["name", isName(values.name)],
    ["email", looksLikeEmail(values.email)],
    ["phone", !values.phone.trim() || isPhone(values.phone)],
  ];
  return checks.flatMap(([field, isValid]) => (isValid ? [] : [field]));
}

/** "2 adults, 1 child" */
export function peopleText({ adults, children }: Pick<RequestValues, "adults" | "children">, { people }: FormWords) {
  const grown = adults === 1 ? people.adult : fill(people.adults, { count: adults });
  if (children === 0) return grown;
  return `${grown}, ${children === 1 ? people.child : fill(people.children, { count: children })}`;
}

/** "Wednesday 12 May 2027", in the language of the page. */
export function dateText(day: string, dateLocale: string) {
  const date = new Intl.DateTimeFormat(dateLocale, { dateStyle: "full", timeZone: "UTC" }).format(new Date(day));
  return dateLocale === "fr-FR" ? frenchDate(date) : date;
}

/** "Horse Riding in Ouirgane (2-hour ride)" */
export function tripText(trip: BookingTrip, formula: string) {
  const label = trip.formulas.find(({ value }) => value === formula)?.label;
  return label ? `${trip.title} (${label})` : trip.title;
}

/** What the form sends. A trip on a chosen day is a booking; anything else is a message that says what is still open. */
export function toRequest(values: RequestValues, trip: BookingTrip | undefined, words: RequestWords, locale: Locale) {
  const contact = { email: values.email.trim(), phone: values.phone.trim(), locale };
  const note = values.note.trim();
  if (trip && values.date) {
    return {
      url: "/api/bookings",
      body: {
        experienceId: trip.id,
        formula: values.formula || undefined,
        date: values.date,
        adults: values.adults,
        children: values.children,
        fullName: values.name.trim(),
        message: note || undefined,
        ...contact,
      },
    };
  }
  const { message } = words;
  const lines = [
    ...(trip ? [tripText(trip, values.formula), trip.url] : [message.noTrip]),
    values.date ? fill(message.date, { date: dateText(values.date, words.dateLocale) }) : message.openDate,
    fill(message.people, { people: peopleText(values, words) }),
    ...(note ? ["", note] : []),
  ];
  return { url: "/api/contact", body: { name: values.name.trim(), message: lines.join("\n"), ...contact } };
}

/**
 * The same request for WhatsApp: the trip and its address, the date and the people. Never the name,
 * the contact details or the note: this text goes through the address of an outside service.
 */
export function whatsappText(values: RequestValues, trip: BookingTrip | undefined, words: RequestWords) {
  const { message, hello } = words;
  const lines = [
    ...(isBookable(values.date) ? [fill(message.date, { date: dateText(values.date, words.dateLocale) })] : []),
    fill(message.people, { people: peopleText(values, words) }),
  ];
  const details = lines.map((line) => `\n${line}`).join("");
  if (trip) return fill(hello.trip, { trip: tripText(trip, values.formula), url: trip.url, details });
  // The last line names the language.
  const end = hello.general.lastIndexOf("\n");
  return hello.general.slice(0, end) + details + hello.general.slice(end);
}

/** Field names of the two routes → fields of the form. */
const API_FIELDS: Record<string, CheckedField | undefined> = {
  experienceId: "trip",
  formula: "formula",
  date: "date",
  fullName: "name",
  name: "name",
  email: "email",
  phone: "phone",
};

type Answer = { reference?: string } | { invalid: CheckedField[] } | { failure: keyof FormWords["failures"] };

/** Longest wait for an answer (ms): after that, the visitor is told, and can send again. */
const PATIENCE = 20_000;

/** Sends a request, and says what its answer means for the visitor. */
export async function sendRequest(url: string, body: object): Promise<Answer> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(PATIENCE),
    });
    const content = (await response.json().catch(() => null)) as {
      data?: { reference?: string };
      error?: { details?: Record<string, unknown> };
    } | null;
    if (response.ok) return { reference: content?.data?.reference };
    if (response.status === 429) return { failure: "tooMany" };
    // The trip was taken off the site while the page was open.
    if (response.status === 404) return { invalid: ["trip"] };
    const invalid = Object.keys(content?.error?.details ?? {}).flatMap((key) => API_FIELDS[key] ?? []);
    return invalid.length > 0 ? { invalid } : { failure: "failed" };
  } catch {
    return { failure: "offline" };
  }
}

/* ---------- draft ---------- */

const DRAFT = "booking";

/**
 * What was typed, kept in this tab until it is sent: another language loads the page again, and so does a
 * phone short of memory. The trip and its option are in the address.
 */
export function readDraft(): RequestValues {
  try {
    const { date, adults, children, name, email, phone, note } = { ...EMPTY, ...JSON.parse(sessionStorage.getItem(DRAFT) ?? "{}") };
    return { ...EMPTY, date, adults, children, name, email, phone, note };
  } catch {
    return EMPTY;
  }
}

/** Null: sent, nothing to keep. A browser that refuses to store only loses this comfort. */
export function keepDraft(values: RequestValues | null) {
  try {
    if (values) sessionStorage.setItem(DRAFT, JSON.stringify(values));
    else sessionStorage.removeItem(DRAFT);
  } catch {
    // Private browsing, or storage switched off.
  }
}
