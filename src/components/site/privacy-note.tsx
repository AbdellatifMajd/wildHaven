import Link from "next/link";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { BRAND } from "./content";
import { localePath, type Locale } from "./i18n";
import { bookingWords } from "./i18n/booking";
import { fill } from "./journey/fill";

/**
 * Under a form: who receives the details and why (`use`), then the rights that Moroccan law gives.
 * What the owner has not filled in the dashboard is left out.
 */
export function PrivacyNote({ settings: { legal, email }, use, locale }: { settings: SiteSettingsData; use: string; locale: Locale }) {
  const { rights, rightsAt, declared, more } = bookingWords(locale).privacy;
  const sentences = [
    fill(use, { name: legal.name || BRAND }),
    email ? fill(rightsAt, { email }) : rights,
    legal.cndp && fill(declared, { number: legal.cndp }),
  ];
  return (
    <p className="note">
      {sentences.filter(Boolean).join(" ")} <Link href={localePath(locale, "/privacy")}>{more}</Link>
    </p>
  );
}
