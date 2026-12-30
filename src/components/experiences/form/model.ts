import { changesOf, withChanges, type Change } from "@/hooks/form-changes";
import type { TypingRules } from "@/hooks/use-form-session";
import { slugify } from "@/lib/slugify";
import {
  createExperienceSchema,
  type CreateExperienceInput,
  type ExperienceTranslation,
  type ExperienceTranslations,
  type PricingTier,
  type UpdateExperienceInput,
} from "@/modules/experiences/experience.schema";
import { EXPERIENCE_TEXTS, type ExperienceTextField, type ExperienceTexts } from "@/modules/experiences/experience.texts";
import { areReadable, readTranslations } from "@/modules/experiences/experience.translations";
import { experienceMapSchema } from "@/modules/experiences/map.schema";
import {
  CONTENT_LOCALES,
  faqSchema,
  imageAltsSchema,
  readJson,
  TRANSLATION_LOCALES,
  type ContentLocale,
  type ImageAlts,
  type Question,
} from "@/modules/shared/content.schema";
import { emptyTexts } from "@/modules/shared/text-fields";
import type { ExperienceDTO, ExperienceType } from "@/types/entities";
import type { GalleryItem, ImageValue } from "@/types/images";
import { toImageList, toStringList } from "@/utils/images";
import { toPricingTiers } from "@/utils/pricing";
import { galleryRefs, toMapPayload, toMapValues, type MapValues } from "../map/map-model";
import { storedChoices } from "./choices";

/**
 * State of the experience form and what it sends to the API. Every language has the same
 * texts: English is only the one that the site cannot do without, kept in the main columns.
 */

/** Alternative text of a photo, by language. */
export type AltTexts = Partial<Record<ContentLocale, string>>;

/** One editable row of the internal prices (strings as typed). */
export type PricingRow = { minPeople: string; maxPeople: string; price: string };

export type ExperienceForm = {
  texts: Record<ContentLocale, ExperienceTexts>;
  /** Null until it is chosen: a new experience never becomes a trek by itself. */
  type: ExperienceType | null;
  days: number;
  /** 0: not shown. */
  level: number;
  /** Confirmed figures of the whole trip, as typed (empty: not shown). */
  distanceKm: string;
  ascentM: string;
  destinationIds: string[];
  gallery: GalleryItem[];
  /** By id of gallery item. */
  alts: Record<string, AltTexts>;
  /** CSS object-position of the first photo. */
  imagePosition: string;
  map: MapValues;
  googleMap: string;
  featured: boolean;
  /** Empty: the automatic address. */
  slug: string;
  sortOrder: string;
  /** Internal prices, never shown on the site. */
  pricing: PricingRow[];
  priceFrom: string;
  childrenDiscount: boolean;
  /** Null: the first photo is shared. */
  ogImage: ImageValue | null;
};

/* ---------- opening ---------- */

export const newPricingRow = (tier?: PricingTier): PricingRow => ({
  minPeople: tier ? String(tier.minPeople) : "",
  maxPeople: tier ? String(tier.maxPeople) : "",
  price: tier ? String(tier.price) : "",
});

/** One text per day. The steps of a one-day experience stay together, whatever way they were stored. */
const toDays = (itinerary: readonly string[], days: number) =>
  days === 1 && itinerary.length > 1 ? [itinerary.join("\n")] : [...itinerary];

type StoredTexts = { [F in ExperienceTextField]?: string | string[] | Question[] | null };

function toTexts(stored: StoredTexts, days: number): ExperienceTexts {
  const text = (field: ExperienceTextField) => (typeof stored[field] === "string" ? (stored[field] as string) : "");
  return {
    ...emptyTexts(EXPERIENCE_TEXTS),
    title: text("title"),
    description: text("description"),
    highlights: text("highlights"),
    itinerary: toDays(toStringList(stored.itinerary), days),
    startPoint: text("startPoint"),
    endPoint: text("endPoint"),
    formulas: toStringList(stored.formulas).join("\n"),
    included: text("included"),
    extras: text("extras"),
    notIncluded: text("notIncluded"),
    guideTip: text("guideTip"),
    details: text("details"),
    faq: readJson(faqSchema, stored.faq, []),
    metaTitle: text("metaTitle"),
    metaDescription: text("metaDescription"),
  };
}

const toGallery = (experience?: ExperienceDTO): GalleryItem[] =>
  toImageList(experience?.images).map((url) => ({ id: url, kind: "existing", url }));

/** Alternative texts by photo. The first photo had its own columns before the others had any. */
function toAlts(experience: ExperienceDTO, translations: ExperienceTranslations): Record<string, AltTexts> {
  const alts: ImageAlts = readJson(imageAltsSchema, experience.imageAlts, {});
  const [cover] = toImageList(experience.images);
  if (!cover) return alts;
  const known = { en: experience.imageAlt ?? "", fr: translations.fr?.imageAlt, es: translations.es?.imageAlt };
  return { ...alts, [cover]: { ...withoutEmpty(known), ...alts[cover] } };
}

const withoutEmpty = (texts: AltTexts): AltTexts =>
  Object.fromEntries(Object.entries(texts).filter(([, text]) => text?.trim()));

/** Share image chosen on purpose. The cover, stored by default, follows the gallery: none was chosen. */
function toOgImage(experience: ExperienceDTO): ImageValue | null {
  const url = experience.ogImage;
  return url && url !== toImageList(experience.images)[0] ? { kind: "existing", url } : null;
}

/** A photo shown from its centre when it is cropped. */
const CENTRE = "50% 50%";

const NEW_FORM: Omit<ExperienceForm, "texts" | "map"> = {
  type: null,
  days: 1,
  level: 0,
  distanceKm: "",
  ascentM: "",
  destinationIds: [],
  gallery: [],
  alts: {},
  imagePosition: CENTRE,
  googleMap: "",
  featured: false,
  slug: "",
  sortOrder: "",
  pricing: [],
  priceFrom: "",
  childrenDiscount: false,
  ogImage: null,
};

export function toForm(experience?: ExperienceDTO): ExperienceForm {
  const map = toMapValues(experience?.map);
  if (!experience) {
    const texts = () => emptyTexts(EXPERIENCE_TEXTS);
    return { ...NEW_FORM, texts: { en: texts(), fr: texts(), es: texts() }, map };
  }
  const { days } = experience;
  const translations = readTranslations(experience.translations);
  const english = toTexts(experience as unknown as StoredTexts, days);
  return {
    texts: {
      // The name column is never empty: a draft borrows the name of another language.
      en: translations.nameFrom ? { ...english, title: "" } : english,
      fr: toTexts(translations.fr ?? {}, days),
      es: toTexts(translations.es ?? {}, days),
    },
    type: experience.type,
    days,
    level: experience.level,
    distanceKm: experience.distanceKm === null ? "" : String(experience.distanceKm),
    ascentM: experience.ascentM === null ? "" : String(experience.ascentM),
    destinationIds: (experience.destinations ?? []).map(({ id }) => id),
    gallery: toGallery(experience),
    alts: toAlts(experience, translations),
    imagePosition: experience.imagePosition,
    map,
    googleMap: experience.googleMap ?? "",
    featured: experience.featured,
    slug: experience.slug,
    sortOrder: String(experience.sortOrder),
    pricing: toPricingTiers(experience.pricing).map((tier) => newPricingRow(tier)),
    priceFrom: experience.priceFrom > 0 ? String(experience.priceFrom) : "",
    childrenDiscount: experience.childrenDiscount,
    ogImage: toOgImage(experience),
  };
}

/**
 * What is stored but cannot be read (changed by hand, or by another version of the site). The form
 * shows it empty; nothing replaces it as long as nobody writes in its place.
 */
export function unreadableParts({ map, translations }: ExperienceDTO): ("map" | "translations")[] {
  return [
    ...(map && !experienceMapSchema.safeParse(map).success ? (["map"] as const) : []),
    ...(areReadable(translations) ? [] : (["translations"] as const)),
  ];
}

/* ---------- changes ---------- */

/** The days after the last one join it: nothing that was written is lost. */
function foldDays(itinerary: readonly string[], days: number) {
  const last = itinerary.slice(days - 1).filter((day) => day.trim() !== "");
  return itinerary.length <= days ? [...itinerary] : [...itinerary.slice(0, days - 1), last.join("\n")];
}

/** Days that `withDays(form, days)` would empty and that hold something: a text in any language, or a place. */
export function movedDays({ texts, map }: ExperienceForm, days: number): number[] {
  const written = CONTENT_LOCALES.flatMap((locale) => texts[locale].itinerary.flatMap((text, index) => (text.trim() ? [index + 1] : [])));
  const moved = [...written, ...map.stops.map((stop) => stop.day)].filter((day) => day > days);
  return [...new Set(moved)].sort((a, b) => a - b);
}

/** Changes the length of the experience. The texts and stops of the days that go away move to the last one. */
export function withDays(form: ExperienceForm, days: number): Pick<ExperienceForm, "days" | "texts" | "map"> {
  const fold = (texts: ExperienceTexts) => ({ ...texts, itinerary: foldDays(texts.itinerary, days) });
  const { en, fr, es } = form.texts;
  return {
    days,
    texts: { en: fold(en), fr: fold(fr), es: fold(es) },
    map: { ...form.map, stops: form.map.stops.map((stop) => (stop.day > days ? { ...stop, day: days } : stop)) },
  };
}

/** What is stored as long as nobody chose: the same rule as in the service. */
export const typeOf = ({ type, days }: Pick<ExperienceForm, "type" | "days">): ExperienceType => type ?? (days > 1 ? "TOUR" : "EXCURSION");

/** An excursion takes one day, a trek two or more. */
export const withType = (form: ExperienceForm, type: ExperienceType) => ({
  type,
  ...withDays(form, type === "EXCURSION" ? 1 : Math.max(2, form.days)),
});

/** Changes the photos. The framing belongs to the first one: another first photo starts from its centre. */
export function withGallery(form: ExperienceForm, gallery: GalleryItem[], opened: ExperienceForm): Partial<ExperienceForm> {
  const [cover, current, former] = [gallery, form.gallery, opened.gallery].map(([first]) => first?.id);
  if (cover === current) return { gallery };
  return { gallery, imagePosition: cover === former ? opened.imagePosition : CENTRE };
}

/** An address made valid while it is typed: "Vallée d'Azz" -> "vallee-d-azz". The last hyphen waits for what follows. */
export function toAddress(typed: string) {
  const address = slugify(typed);
  return address && /[^\p{L}\p{M}\p{N}]$/u.test(typed) ? `${address}-` : address;
}

/* ---------- request ---------- */

/** "12,5" and "1 850" as they are typed here; undefined when empty. */
export const toNumber = (typed: string) => {
  const clean = typed.replace(/\s/g, "").replace(",", ".");
  return clean === "" ? undefined : Number(clean);
};

/** A day in the middle keeps its place, even without a text. */
function trimDays(days: readonly string[]) {
  const last = days.findLastIndex((day) => day.trim() !== "");
  return days.slice(0, last + 1).map((day) => day.trim());
}

/** A blank row keeps its place before others: the languages are matched row by row. */
const trimQuestions = (faq: readonly Question[]) =>
  faq.slice(0, faq.findLastIndex(({ question, answer }) => question.trim() !== "" || answer.trim() !== "") + 1);

/** Every text of a language as the API stores it, empty ones included. A blank line at the top of a list holds the place of one to translate. */
function toStoredTexts(all: ExperienceForm["texts"], locale: ContentLocale) {
  const texts = all[locale];
  return {
    title: texts.title.trim(),
    description: texts.description.trim(),
    highlights: texts.highlights.trimEnd(),
    itinerary: trimDays(texts.itinerary),
    startPoint: texts.startPoint.trim(),
    endPoint: texts.endPoint.trim(),
    formulas: storedChoices({ en: all.en.formulas, fr: all.fr.formulas, es: all.es.formulas }, locale),
    included: texts.included.trimEnd(),
    extras: texts.extras.trimEnd(),
    notIncluded: texts.notIncluded.trimEnd(),
    guideTip: texts.guideTip.trim(),
    details: texts.details.trim(),
    faq: trimQuestions(texts.faq),
    metaTitle: texts.metaTitle.trim(),
    metaDescription: texts.metaDescription.trim(),
  };
}

/** The first language that has a name. */
const namedLocale = (texts: ExperienceForm["texts"]) => CONTENT_LOCALES.find((locale) => texts[locale].title.trim());

/** Name used until the English one is written. */
export const baseTitle = (texts: ExperienceForm["texts"]) => texts[namedLocale(texts) ?? "en"].title.trim();

/** French and Spanish texts: an empty field is left out, and so is a language without any text. */
function toTranslations({ texts, gallery, alts }: ExperienceForm): ExperienceTranslations {
  const named = namedLocale(texts);
  const cover = gallery[0] && alts[gallery[0].id];
  const entries = TRANSLATION_LOCALES.map((locale) => {
    const stored: ExperienceTranslation = { ...toStoredTexts(texts, locale), imageAlt: cover?.[locale]?.trim() };
    return [locale, Object.fromEntries(Object.entries(stored).filter(([, value]) => value?.length))] as const;
  });
  return {
    ...Object.fromEntries(entries.filter(([, texts]) => Object.keys(texts).length > 0)),
    ...(named && named !== "en" && { nameFrom: named }),
  };
}

/** The alternative texts of the photos still in the gallery, by path or "file:<n>". */
function toImageAlts({ gallery, alts }: ExperienceForm): ImageAlts {
  const refs = galleryRefs(gallery);
  return Object.fromEntries(
    gallery.flatMap(({ id }) => {
      const texts = withoutEmpty(alts[id] ?? {});
      const ref = refs.get(id);
      return ref && Object.keys(texts).length > 0 ? [[ref, texts]] : [];
    }),
  );
}

const typedFigures = ({ minPeople, maxPeople, price }: PricingRow) => [minPeople, maxPeople, price].filter((typed) => typed.trim());
export const isBlankRow = (row: PricingRow) => typedFigures(row).length === 0;
/** A row of prices that is started and not finished. It cannot be stored: the form says so. */
export const isUnfinishedRow = (row: PricingRow) => [1, 2].includes(typedFigures(row).length);

const toTiers = (rows: readonly PricingRow[]) =>
  rows
    .filter((row) => typedFigures(row).length === 3)
    .map(({ minPeople, maxPeople, price }) => ({
      minPeople: toNumber(minPeople),
      maxPeople: toNumber(maxPeople),
      price: toNumber(price),
    })) as PricingTier[];

/** Stands for a new share image among the values; the file itself goes into the request. */
const NEW_OG_IMAGE = "file";

/** Everything the form says, as the API names it. `savedImages`: what a stop's photo may still refer to. */
function toPayload(form: ExperienceForm, savedImages: readonly string[]) {
  const { gallery, alts, map, ogImage } = form;
  const tiers = toTiers(form.pricing);
  return {
    ...toStoredTexts(form.texts, "en"),
    title: baseTitle(form.texts),
    type: form.type ?? undefined,
    days: form.days,
    level: form.level,
    distanceKm: toNumber(form.distanceKm) ?? null,
    ascentM: toNumber(form.ascentM) ?? null,
    destinationIds: form.destinationIds,
    images: [...galleryRefs(gallery).values()],
    imageAlt: (gallery[0] && alts[gallery[0].id]?.en?.trim()) ?? "",
    imageAlts: toImageAlts(form),
    imagePosition: form.imagePosition,
    ogImage: ogImage && (ogImage.kind === "new" ? NEW_OG_IMAGE : ogImage.url),
    translations: toTranslations(form),
    map: toMapPayload(map, gallery, savedImages),
    googleMap: form.googleMap.trim(),
    featured: form.featured,
    slug: slugify(form.slug) || undefined,
    sortOrder: toNumber(form.sortOrder),
    pricing: tiers,
    // The API takes the lowest price of the tiers.
    priceFrom: tiers.length > 0 ? undefined : (toNumber(form.priceFrom) ?? 0),
    childrenDiscount: form.childrenDiscount,
  };
}

type Payload = ReturnType<typeof toPayload>;
export type ExperienceChanges = UpdateExperienceInput & { published?: boolean };

/** Whether the value is the one a new experience has anyway. */
const isDefault = (value: unknown) => !value || (typeof value === "object" && Object.keys(value).length === 0);

const NO_MAP = toMapValues(null);

/** What a new experience sends: only what was filled in. */
export function toCreation(form: ExperienceForm): CreateExperienceInput {
  const { map, ...payload } = toPayload(form, []);
  const filled = Object.fromEntries(Object.entries(payload).filter(([, value]) => !isDefault(value)));
  return { ...filled, ...(map.stops.length > 0 && { map }) } as CreateExperienceInput;
}

/**
 * What changed since the experience was opened (`opened`: its form at that moment). Both sides go
 * through the same conversion, so a value that nobody touched is never sent, however it was stored.
 */
export function toChanges(saved: ExperienceDTO, form: ExperienceForm, opened = toForm(saved)): UpdateExperienceInput {
  const images = toImageList(saved.images);
  // A map can hold thousands of points: it is only compared when somebody touched it.
  const hasSameMap = form.map === opened.map && form.gallery === opened.gallery;
  const [before, after] = [opened, form].map((side) => toPayload(hasSameMap ? { ...side, map: NO_MAP } : side, images));
  const keys = (Object.keys(after) as (keyof Payload)[]).filter(
    (key) => after[key] !== undefined && JSON.stringify(before[key]) !== JSON.stringify(after[key]),
  );
  return Object.fromEntries(keys.map((key) => [key, after[key]])) as UpdateExperienceInput;
}

const newFiles = (gallery: readonly GalleryItem[]) => gallery.flatMap((item) => (item.kind === "new" ? [item.file] : []));

const toField = (value: unknown) =>
  value === null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);

/** The multipart request of src/modules/experiences/experience.form.ts. */
function toMultipart({ images, ogImage, ...fields }: ExperienceChanges, form: ExperienceForm) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) if (value !== undefined) body.append(name, toField(value));
  if (images) body.append("imageOrder", JSON.stringify(images));
  for (const file of newFiles(form.gallery)) body.append("images", file);
  if (form.ogImage?.kind === "new") body.append("ogImage", form.ogImage.file);
  else if (ogImage === null) body.append("ogImage", "");
  return body;
}

export const toCreateBody = (form: ExperienceForm, published: boolean) =>
  toMultipart({ ...toCreation(form), published }, form);

/** Body of the PATCH: JSON, or multipart when there are new files to send. */
export function toUpdateBody(changes: ExperienceChanges, form: ExperienceForm) {
  const hasFiles = newFiles(form.gallery).length > 0 || form.ogImage?.kind === "new";
  return hasFiles ? toMultipart(changes, form) : changes;
}

/* ---------- validation ---------- */

/** Texts of the photos by place in the gallery: a new photo has no path yet. */
const altsByPlace = ({ gallery, alts }: ExperienceForm) =>
  Object.fromEntries(gallery.map(({ id }, index) => [`/${index}`, withoutEmpty(alts[id] ?? {})]));

/** Has its own checks (the map), is chosen from a list (the photos), or repeats the text of the first photo. */
const NOT_CHECKED = { map: true, images: true, ogImage: true, imageAlt: true } as const;

/**
 * What the API would refuse, as [path in the form, issue]: "texts.fr.title", "ascentM",
 * "texts.en.faq.0.answer", "gallery.2.fr" for the text of the third photo.
 */
export function formIssues(form: ExperienceForm) {
  const candidate = { ...toPayload(form, []), imageAlts: altsByPlace(form) };
  const result = createExperienceSchema.omit(NOT_CHECKED).safeParse(candidate, { reportInput: true });
  return (result.error?.issues ?? []).map((issue) => ({ path: toFormPath(issue.path, form), issue }));
}

const isTextField = (field: string): field is ExperienceTextField => field in EXPERIENCE_TEXTS;

/** Where the form shows the field that the API calls `path`. */
export function toFormPath([root, ...rest]: readonly PropertyKey[], { texts }: Pick<ExperienceForm, "texts">) {
  const field = String(root);
  if (field === "translations") return rest[1] === "imageAlt" ? `gallery.0.${String(rest[0])}` : ["texts", ...rest].join(".");
  // The name may be the one of another language.
  if (field === "title") return `texts.${namedLocale(texts) ?? "en"}.title`;
  if (isTextField(field)) return ["texts", "en", field, ...rest].join(".");
  if (field === "images") return "gallery";
  if (field === "imageAlts") return ["gallery", String(rest[0]).slice(1), ...rest.slice(1)].join(".");
  return field === "pricing" ? field : [field, ...rest].join(".");
}

/* ---------- what was typed, put back on another version ---------- */

const isChoice = ({ path }: Change) => path[0] === "texts" && path[2] === "formulas";
const isAboutDays = ({ path }: Change) => path[0] === "days" || path[0] === "map" || path[2] === "itinerary";

export const TYPING_RULES: TypingRules<ExperienceForm> = {
  /** The names of an option are matched line by line: the lists of the three languages go together. */
  changesOf(opened, form) {
    const changes = changesOf(opened, form);
    if (!changes.some(isChoice)) return changes;
    const lists = CONTENT_LOCALES.map((locale) => ({
      path: ["texts", locale, "formulas"],
      from: opened.texts[locale].formulas,
      to: form.texts[locale].formulas,
    }));
    return [...changes.filter((change) => !isChoice(change)), ...lists];
  },
  /** The other version may have fewer days: what was typed for the ones that are gone joins the last one. */
  withChanges(form, changes) {
    const next = withChanges(form, changes);
    return changes.some(isAboutDays) && movedDays(next, next.days).length > 0 ? { ...next, ...withDays(next, next.days) } : next;
  },
};
