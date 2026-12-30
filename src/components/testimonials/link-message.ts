import { answerLocale, type Answer } from "@/components/bookings/answer";
import { dateText } from "@/components/site/booking-request";
import type { Locale } from "@/components/site/i18n/config";
import { typeset } from "@/components/site/i18n/typography";
import { fill } from "@/components/site/journey/fill";
import type { BookingDTO, ReviewInviteDTO } from "@/types/entities";

/** The message that brings a personal link, in the language of the traveller. The team reads it before it leaves. */

const en = {
  subject: "How was your trip with Wild Haven?",
  text: `Hello {name},

This is Wild Haven. Thank you for travelling with us: {trip}.

Would you like to tell us how it went? This personal link lets you write a review, good or bad. It takes a few minutes and needs no account:
{url}

You can write one review with it, until {date}. Our team reads each review before it is published, and never changes your words.`,
};

const fr: typeof en = typeset<typeof en>({
  subject: "Comment s'est passé votre voyage avec Wild Haven ?",
  text: `Bonjour {name},

Ici Wild Haven. Merci d'avoir voyagé avec nous : {trip}.

Voulez-vous nous dire comment cela s'est passé ? Avec ce lien personnel, vous pouvez écrire votre avis, bon ou mauvais, en quelques minutes et sans créer de compte :
{url}

Il permet d'écrire un seul avis, jusqu'au {date}. Notre équipe lit chaque avis avant de le publier, sans jamais en changer les mots.`,
});

const es: typeof en = {
  subject: "¿Qué tal tu viaje con Wild Haven?",
  text: `Hola, {name}:

Somos Wild Haven. Gracias por viajar con nosotros: {trip}.

¿Quieres contarnos cómo fue? Con este enlace personal puedes escribir tu opinión, buena o mala, en unos minutos y sin crear una cuenta:
{url}

Permite escribir una sola opinión, hasta el {date}. Nuestro equipo lee cada opinión antes de publicarla y nunca cambia tus palabras.`,
};

const TEXTS: Record<Locale, typeof en> = { en, fr, es };
const DATE_LOCALES: Record<Locale, string> = { en: "en-GB", fr: "fr-FR", es: "es-ES" };

export function linkMessage({ recipient, locale: stored, url, expiresAt, experience }: ReviewInviteDTO): Answer {
  const locale = answerLocale(stored);
  const { subject, text } = TEXTS[locale];
  return {
    subject,
    text: fill(text, {
      name: recipient ?? "",
      trip: experience.names[locale].title,
      url,
      date: dateText(expiresAt, DATE_LOCALES[locale]),
    }),
  };
}

/** "Anna Smith" → "Anna": only a start, which the team can correct. */
export const firstNameOf = (fullName: string) => fullName.trim().split(/\s+/)[0] ?? "";

/**
 * The bookings whose traveller can be asked: confirmed, from the day of departure, the latest first.
 * `chosen`: asked for by its address, offered whatever its date.
 */
export function askableBookings(bookings: readonly BookingDTO[], chosen: string | null, now = new Date()) {
  const today = now.toISOString().slice(0, 10);
  return bookings
    .filter(({ id, status, date }) => id === chosen || (status === "CONFIRMED" && date.slice(0, 10) <= today))
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}
