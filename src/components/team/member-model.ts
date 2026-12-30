import { CONTENT_LOCALES, readJson, TRANSLATION_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { isWritten, untranslated, type TextSpecs, type TextsOf } from "@/modules/shared/text-fields";
import { publishingNeeds } from "@/modules/team/team.rules";
import { createMemberSchema, memberTranslationsSchema, type MemberTranslations, type UpdateMemberInput } from "@/modules/team/team.schema";
import { TEAM_TEXTS } from "@/modules/team/team.texts";
import type { TeamMemberDTO } from "@/types/entities";
import type { ImageValue } from "@/types/images";
import { toStringList } from "@/utils/images";

/** State of the form of a member, and what it sends to the API. */

/** The texts written in every language. The certifications are not: they are shown as they are on the document. */
export const MEMBER_TEXTS = { role: TEAM_TEXTS.role, bio: TEAM_TEXTS.bio } as const satisfies TextSpecs;
export type MemberTextField = keyof typeof MEMBER_TEXTS;
export const MEMBER_TEXT_FIELDS = Object.keys(MEMBER_TEXTS) as MemberTextField[];

export type MemberTexts = Record<ContentLocale, TextsOf<typeof MEMBER_TEXTS>>;
export type MemberForm = {
  name: string;
  texts: MemberTexts;
  certifications: string;
  photo: ImageValue | null;
  /** Codes of the languages spoken. */
  languages: string[];
  hasConsent: boolean;
};

const translationsOf = (member?: TeamMemberDTO) => readJson(memberTranslationsSchema, member?.translations, {});

function textsOf(member?: TeamMemberDTO): MemberTexts {
  const { fr, es } = translationsOf(member);
  const texts = (stored?: { role?: string | null; bio?: string | null }) => ({ role: stored?.role ?? "", bio: stored?.bio ?? "" });
  return { en: texts(member), fr: texts(fr), es: texts(es) };
}

/** What the person does, in the language of whoever reads the list, or in one where it is written. */
export function roleIn(member: TeamMemberDTO, writing: ContentLocale) {
  const texts = textsOf(member);
  return [writing, ...CONTENT_LOCALES].map((locale) => texts[locale].role.trim()).find(Boolean);
}

export const toForm = (member?: TeamMemberDTO): MemberForm => ({
  name: member?.name ?? "",
  texts: textsOf(member),
  certifications: member?.certifications ?? "",
  photo: member?.photo ? { kind: "existing", url: member.photo } : null,
  languages: toStringList(member?.languages),
  hasConsent: member?.hasConsent ?? false,
});

/** What the form says, as the API names it. A new photo travels beside it (`toBody`). */
function toPayload({ name, texts, certifications, photo, languages, hasConsent }: MemberForm, stored: MemberTranslations) {
  const written = (locale: ContentLocale) => ({ role: texts[locale].role.trim(), bio: texts[locale].bio.trim() });
  const translations = TRANSLATION_LOCALES.map((locale) => {
    const filled = Object.entries({ ...stored[locale], ...written(locale) }).filter(([, text]) => text);
    return [locale, Object.fromEntries(filled)] as const;
  });
  return {
    name: name.trim(),
    ...written("en"),
    certifications: certifications.trim(),
    translations: Object.fromEntries(translations.filter(([, language]) => Object.keys(language).length > 0)) as MemberTranslations,
    languages,
    hasConsent,
    photo: photo?.kind === "existing" ? photo.url : null,
  };
}

/** What the person changed since the form was opened. Nothing else is sent. */
export function toChanges(opened: MemberForm, form: MemberForm, member?: TeamMemberDTO): UpdateMemberInput {
  const stored = translationsOf(member);
  const [before, after] = [toPayload(opened, stored), toPayload(form, stored)];
  const changed = Object.entries(after).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(before[key as keyof typeof before]));
  return Object.fromEntries(changed);
}

export const isChanged = (opened: MemberForm, form: MemberForm) => form.photo?.kind === "new" || Object.keys(toChanges(opened, form)).length > 0;

/** What prevents saving, with the path of the field in the form: "name", "texts.fr.bio". */
export function memberIssues(form: MemberForm) {
  const result = createMemberSchema.safeParse(toPayload(form, {}), { reportInput: true });
  return (result.error?.issues ?? []).map((issue) => {
    const [first, ...rest] = issue.path.map(String);
    const isText = first in MEMBER_TEXTS;
    return { path: first === "translations" ? ["texts", ...rest].join(".") : isText ? `texts.en.${first}` : first, issue };
  });
}

/** What prevents publishing. */
export const needsOf = ({ texts: { en, ...translations }, hasConsent }: Pick<MemberForm, "texts" | "hasConsent">) =>
  publishingNeeds({ ...en, hasConsent, translations });

/** Texts that another language has and this one has not. */
export const missingTexts = (texts: MemberTexts, locale: ContentLocale) => [
  ...new Set(CONTENT_LOCALES.flatMap((source) => untranslated(MEMBER_TEXTS, texts[source], texts[locale]))),
];

/** Languages in which the site shows English instead of a text. */
export const untranslatedLocales = (texts: MemberTexts) =>
  TRANSLATION_LOCALES.filter((locale) => MEMBER_TEXT_FIELDS.some((field) => isWritten(texts.en[field]) && !isWritten(texts[locale][field])));
