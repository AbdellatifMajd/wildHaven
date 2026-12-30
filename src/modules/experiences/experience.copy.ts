import { randomUUID } from "node:crypto";
import { copyFile } from "node:fs/promises";
import path from "node:path";
import { deleteUploads, resolveUpload } from "@/lib/storage";
import { experienceService } from ".";
import type { ExperienceWithMap } from "./experience.repository";
import { createExperienceSchema, experienceTranslationSchema, TRANSLATION_LOCALES, type CreateExperienceInput } from "./experience.schema";
import { readTranslations } from "./experience.translations";

const COPY_OF = { en: "Copy of", fr: "Copie de", es: "Copia de" } as const;
const MAX_NAME = 191;
const copyName = (locale: keyof typeof COPY_OF, name: string) => `${COPY_OF[locale]} ${name}`.slice(0, MAX_NAME).trim();

/** Written for Google about the original: two pages with the same words would compete there. */
const FOR_GOOGLE = { metaTitle: true, metaDescription: true } as const;
const copiedTexts = experienceTranslationSchema.omit(FOR_GOOGLE);
/** The copy has its own address, its own place in the lists and its own state. */
const copiedPage = createExperienceSchema.omit({ ...FOR_GOOGLE, slug: true, sortOrder: true, featured: true, published: true });

/** The same page as a draft, under another name. */
export function toCopy({ translations, map, destinations, ...page }: ExperienceWithMap): CreateExperienceInput {
  const { nameFrom, ...stored } = readTranslations(translations);
  const translated = TRANSLATION_LOCALES.flatMap((locale) => {
    const { title, ...texts } = copiedTexts.parse(stored[locale] ?? {});
    return stored[locale] ? [[locale, { ...texts, title: title && copyName(locale, title) }] as const] : [];
  });
  return copiedPage.parse({
    ...Object.fromEntries(Object.entries(page).filter(([, value]) => value !== null)),
    title: copyName(nameFrom ?? "en", page.title),
    translations: { ...Object.fromEntries(translated), nameFrom },
    map: map ?? undefined,
    destinationIds: destinations.map(({ id }) => id),
  });
}

/** The photos sent by the team, wherever they are named: gallery, their texts, share image, map. */
const UPLOAD = /\/uploads\/experiences\/[\w-]+\.\w+/g;

/** Copies a stored photo and gives the address of the new file; nothing when the file is no longer there. */
async function copyPhoto(photo: string) {
  const name = `${randomUUID()}${path.extname(photo)}`;
  const from = resolveUpload(["experiences", path.basename(photo)]);
  const to = resolveUpload(["experiences", name]);
  if (!from || !to) return undefined;
  try {
    await copyFile(from, to);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
  return `/uploads/experiences/${name}`;
}

/**
 * A draft that starts from another experience: its texts, its map, its destinations. Its photos are
 * files of its own: one that belonged to two pages would go away from both.
 */
export async function copyExperience(id: string) {
  const original = JSON.stringify(await experienceService.findForEditing(id));
  const photos = new Map<string, string>();
  try {
    for (const photo of new Set(original.match(UPLOAD))) {
      const copy = await copyPhoto(photo);
      if (copy) photos.set(photo, copy);
    }
    return await experienceService.create(toCopy(JSON.parse(original.replace(UPLOAD, (photo) => photos.get(photo) ?? photo))));
  } catch (error) {
    await deleteUploads([...photos.values()]);
    throw error;
  }
}
