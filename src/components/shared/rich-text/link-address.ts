import { z } from "zod";

const webAddress = z.url({ protocol: /^https?$/, hostname: z.regexes.domain });
const EMAIL = /^[^\s@:/]+@[^\s@/]+\.[a-z]{2,}$/i;

/**
 * The address of a link from what was typed: a page of the site ("/treks"), a site with or
 * without its "https://", an email. Null when it is none of them.
 */
export function toLinkAddress(typed: string): string | null {
  const text = typed.trim();
  if (text.startsWith("/")) return /^\/(?!\/)\S*$/.test(text) ? text : null;
  if (/^(?:mailto|tel):\S+$/i.test(text)) return text;
  if (EMAIL.test(text)) return `mailto:${text}`;
  const address = /^https?:/i.test(text) ? text : `https://${text}`;
  return webAddress.safeParse(address).success ? address : null;
}
