/** Longest number kept in the database (`Booking.phone`, `ContactMessage.phone`). */
export const PHONE_MAX = 20;

/** Countries whose numbers lose their first zero after the country code: "+33 06…" is always a mistake. */
const ZERO_AFTER_CODE = /^(212|31|32|33|353|41|43|44|46|49|61)0(?=\d)/;

/** Starts with a country code. Without it, WhatsApp cannot open the number. */
export const isInternational = (display: string) => /^\s*(\+|00)/.test(display);

/** "+212 (0)677 826 045" and "00212 0677…" → "212677826045". A national number keeps its digits. */
function digitsOf(display: string) {
  if (!isInternational(display)) return display.replace(/\D/g, "");
  return display
    .replace(/\(0\)/g, "")
    .replace(/\D/g, "")
    .replace(/^00/, "")
    .replace(ZERO_AFTER_CODE, "$1");
}

/** `tel:` value of a displayed number: "+212 (0)672 470 231" → "tel:+212672470231". */
export const telHref = (display: string) => `tel:${isInternational(display) ? "+" : ""}${digitsOf(display)}`;

/** wa.me link with an optional message, ready to send. */
export function whatsappUrl(display: string, text?: string) {
  const base = `https://wa.me/${digitsOf(display)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Keep display formatting and show each WhatsApp destination once. */
export function whatsappNumbers(first: string, second?: string | null) {
  const seen = new Set<string>();
  return [first, second ?? ""]
    .map((value) => value.trim())
    .filter((value) => {
      const digits = digitsOf(value);
      if (!digits || seen.has(digits)) return false;
      seen.add(digits);
      return true;
    });
}

/** Whether a typed text can be a phone number: 6 to 15 digits, and nothing but the signs people put between them. */
export function isPhone(value: string) {
  const digits = value.replace(/\D/g, "").length;
  return /^\+?[\d\s().\-/]+$/.test(value.trim()) && digits >= 6 && digits <= 15;
}

/** A typed number as it is kept: its own spacing, or the digits alone when that is too long. */
export function tidyPhone(value: string) {
  const text = value.trim().replace(/\s+/g, " ");
  return text.length <= PHONE_MAX ? text : telHref(text).slice("tel:".length);
}
