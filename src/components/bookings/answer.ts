import { dateText, peopleText } from "@/components/site/booking-request";
import { bookingWords } from "@/components/site/i18n/booking";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/components/site/i18n/config";
import { typeset } from "@/components/site/i18n/typography";
import { fill } from "@/components/site/journey/fill";
import type { BookingDTO, BookingStatus, ContactMessageDTO } from "@/types/entities";
import { isInternational, isPhone } from "@/utils/phone";

/** Answers ready to be read again, changed and sent by the team, in the language of the traveller. */

export type Answer = { subject: string; text: string };

/** Who is answered: the traveller of a booking, or the author of a message. */
export type Person = { name: string; email: string; phone: string | null; locale: string | null };

export const travellerOf = ({ fullName, email, phone, locale }: Pick<BookingDTO, "fullName" | "email" | "phone" | "locale">): Person => ({ name: fullName, email, phone, locale });

/** WhatsApp only finds a number with its country code. */
export const hasWhatsapp = (phone: string | null): phone is string => !!phone && isPhone(phone) && isInternational(phone);

/** What an answer to a booking says. The question itself is typed at the end of the text. */
export const ANSWER_KINDS = ["question", "confirmed", "cancelled"] as const;
export type AnswerKind = (typeof ANSWER_KINDS)[number];

export const KIND_OF_STATUS: Record<BookingStatus, AnswerKind> = {
  PENDING: "question",
  CONFIRMED: "confirmed",
  CANCELLED: "cancelled",
};

const en = {
  hello: "Hello {name},",
  line: "{label}: {value}",
  booking: {
    question: {
      subject: "Your request to Wild Haven ({reference})",
      opening: "This is Wild Haven. Thank you for your request.",
      closing: "Before we confirm it, we have a question: ",
    },
    confirmed: {
      subject: "Your booking with Wild Haven is confirmed ({reference})",
      opening: "This is Wild Haven. Your booking is confirmed.",
      closing: "If your plans change or if you have a question, just reply to this message.",
    },
    cancelled: {
      subject: "Your booking with Wild Haven is cancelled ({reference})",
      opening: "This is Wild Haven. Your booking is cancelled.",
      closing: "If this is a mistake, or if you would prefer another date, just reply to this message.",
    },
  } satisfies Record<AnswerKind, { subject: string; opening: string; closing: string }>,
  message: {
    subject: "Your message to Wild Haven",
    opening: "This is Wild Haven. Thank you for your message.",
  },
};

const fr: typeof en = typeset<typeof en>({
  hello: "Bonjour {name},",
  line: "{label} : {value}",
  booking: {
    question: {
      subject: "Votre demande à Wild Haven ({reference})",
      opening: "Ici Wild Haven. Merci pour votre demande.",
      closing: "Avant de la confirmer, nous avons une question : ",
    },
    confirmed: {
      subject: "Votre réservation Wild Haven est confirmée ({reference})",
      opening: "Ici Wild Haven. Votre réservation est confirmée.",
      closing: "Si vos projets changent ou si vous avez une question, répondez simplement à ce message.",
    },
    cancelled: {
      subject: "Votre réservation Wild Haven est annulée ({reference})",
      opening: "Ici Wild Haven. Votre réservation est annulée.",
      closing: "S'il s'agit d'une erreur, ou si vous préférez une autre date, répondez simplement à ce message.",
    },
  },
  message: {
    subject: "Votre message à Wild Haven",
    opening: "Ici Wild Haven. Merci pour votre message.",
  },
});

const es: typeof en = {
  hello: "Hola, {name}:",
  line: "{label}: {value}",
  booking: {
    question: {
      subject: "Tu solicitud a Wild Haven ({reference})",
      opening: "Somos Wild Haven. Gracias por tu solicitud.",
      closing: "Antes de confirmarla, tenemos una pregunta: ",
    },
    confirmed: {
      subject: "Tu reserva con Wild Haven está confirmada ({reference})",
      opening: "Somos Wild Haven. Tu reserva está confirmada.",
      closing: "Si cambian tus planes o tienes alguna pregunta, responde a este mensaje.",
    },
    cancelled: {
      subject: "Tu reserva con Wild Haven está cancelada ({reference})",
      opening: "Somos Wild Haven. Tu reserva está cancelada.",
      closing: "Si es un error o prefieres otra fecha, responde a este mensaje.",
    },
  },
  message: {
    subject: "Tu mensaje a Wild Haven",
    opening: "Somos Wild Haven. Gracias por tu mensaje.",
  },
};

const TEXTS: Record<Locale, typeof en> = { en, fr, es };
const DATE_LOCALES: Record<Locale, string> = { en: "en-GB", fr: "fr-FR", es: "es-ES" };

/** Requests stored before the site had three languages have none: they were made in English. */
export const answerLocale = (stored: string | null): Locale => (isLocale(stored) ? stored : DEFAULT_LOCALE);

export function bookingAnswer(booking: BookingDTO, kind: AnswerKind, locale: Locale): Answer {
  const { hello, line, booking: texts } = TEXTS[locale];
  const { subject, opening, closing } = texts[kind];
  const { form } = bookingWords(locale);
  const { title, formula } = booking.experience.names[locale];
  const details = [
    [form.sent.trip, title],
    [form.sent.formula, formula],
    [form.sent.date, dateText(booking.date, DATE_LOCALES[locale])],
    [form.sent.people, peopleText(booking, form)],
    [form.sent.reference, booking.reference],
  ].flatMap(([label, value]) => (label && value ? [fill(line, { label, value })] : []));

  return {
    subject: fill(subject, { reference: booking.reference }),
    text: [fill(hello, { name: booking.fullName }), opening, details.join("\n"), closing].join("\n\n"),
  };
}

/** The answer that fits a booking today, in the language of the traveller. */
export const currentAnswer = (booking: BookingDTO) =>
  bookingAnswer(booking, KIND_OF_STATUS[booking.status], answerLocale(booking.locale));

/** The answer itself is typed after these two lines. */
export function messageAnswer({ name }: Pick<ContactMessageDTO, "name">, locale: Locale): Answer {
  const { hello, message } = TEXTS[locale];
  return { subject: message.subject, text: `${fill(hello, { name })}\n\n${message.opening}\n\n` };
}

export const currentMessageAnswer = (message: ContactMessageDTO) => messageAnswer(message, answerLocale(message.locale));

/** Opens the mail software with the answer in it. Its lines end with CRLF (RFC 6068). */
export function mailtoUrl(email: string, { subject, text }: Answer) {
  const address = encodeURIComponent(email).replace("%40", "@");
  const body = encodeURIComponent(text.replaceAll("\n", "\r\n"));
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${body}`;
}
