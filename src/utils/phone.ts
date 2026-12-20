/** `tel:` value of a displayed number: "+212 672 470 231" → "+212672470231". */
export const telHref = (display: string) => `tel:${display.replace(/[^\d+]/g, "")}`;

/** wa.me number (digits only): "+212 677 826 045" → "212677826045". */
export const whatsappDigits = (display: string) => display.replace(/\D/g, "");

/** wa.me link with an optional prefilled message. */
export function whatsappUrl(display: string, text?: string) {
  const base = `https://wa.me/${whatsappDigits(display)}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Keep display formatting and show each WhatsApp destination once. */
export function whatsappNumbers(first: string, second?: string | null) {
  const seen = new Set<string>();
  return [first, second ?? ""].map((value) => value.trim()).filter((value) => {
    const digits = whatsappDigits(value);
    if (!digits || seen.has(digits)) return false;
    seen.add(digits);
    return true;
  });
}
