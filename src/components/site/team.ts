import type { AboutTexts } from "@/modules/settings/settings.schema";
import type { TeamTextField, TeamTexts } from "@/modules/team/team.texts";
import { toStringList } from "@/utils/images";
import { toLines } from "@/utils/text";
import { joinNames } from "./format";
import { getDictionary, type Locale } from "./i18n";
import { localizer } from "./localize";
import { toTranslations } from "./place";

/** A member of the team as the public site shows them, in one language: always with their agreement. */
export type Member = {
  id: string;
  name: string;
  role: string;
  bio: string;
  photo: string;
  /** Codes of the languages spoken: "ber", "ar", "fr"… */
  languages: string[];
  certifications: string[];
  updatedAt: string;
  english: TeamTextField[];
};

export type MemberRow = {
  id: string;
  name: string;
  role: string | null;
  bio: string | null;
  photo: string | null;
  languages: unknown;
  certifications: string | null;
  translations: unknown;
  updatedAt: Date | string;
};

export type MemberSource = { member: Member; translations: Partial<Record<string, Partial<TeamTexts>>> };

export const toMemberSource = (row: MemberRow): MemberSource => ({
  member: {
    id: row.id,
    name: row.name,
    role: row.role ?? "",
    bio: row.bio ?? "",
    photo: row.photo ?? "",
    languages: toStringList(row.languages),
    certifications: toLines(row.certifications ?? ""),
    updatedAt: new Date(row.updatedAt).toISOString(),
    english: [],
  },
  translations: toTranslations<TeamTexts>(row.translations),
});

export function localizeMember({ member: source, translations }: MemberSource, locale: Locale): Member {
  const t = translations[locale] ?? {};
  const { pick, text, english } = localizer<TeamTextField>(locale, t);
  return {
    ...source,
    role: text("role", source.role),
    bio: text("bio", source.bio),
    certifications: pick("certifications", toLines(t.certifications ?? ""), source.certifications),
    english: english(),
  };
}

/**
 * Presentation of the team: the owner's text, in English while it is not translated (`lang` says
 * so), or the words of the home page while there is none.
 */
export function teamPresentation(about: AboutTexts, locale: Locale): { text: string; lang?: "en" } {
  if (about[locale]) return { text: about[locale] };
  if (about.en) return { text: about.en, lang: "en" };
  return { text: getDictionary(locale).home.aboutText.join("\n") };
}

/** Whether the page about the team is really written in its language (see `isTranslated` in ./trip.ts). */
export const isTeamTranslated = (about: AboutTexts, members: readonly Pick<Member, "english">[], locale: Locale) =>
  !teamPresentation(about, locale).lang && !members.some(({ english }) => english.includes("bio"));

/** The two spoken languages of Morocco that `Intl` does not name, or not everywhere. */
const LANGUAGE_NAMES: Partial<Record<string, Record<Locale, string>>> = {
  ber: { en: "Berber", fr: "berbère", es: "bereber" },
  ary: { en: "Moroccan Arabic", fr: "arabe marocain", es: "árabe marroquí" },
};

/** Name of a language from its code, for the page about the team and for the dashboard's list. */
export function languageName(code: string, locale: Locale) {
  const own = LANGUAGE_NAMES[code]?.[locale];
  if (own) return own;
  try {
    return new Intl.DisplayNames([locale], { type: "language" }).of(code) ?? code;
  } catch {
    // Not a code: a word typed by hand is shown as it is.
    return code;
  }
}

/** "Berber, Arabic and French" */
export const spokenLanguages = (codes: readonly string[], locale: Locale) =>
  joinNames(codes.map((code) => languageName(code, locale)), locale);
