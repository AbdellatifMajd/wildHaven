import { DESTINATION_NEEDS, destinationNeeds } from "@/modules/destinations/destination.rules";
import { createDestinationSchema, destinationTranslationsSchema } from "@/modules/destinations/destination.schema";
import { DESTINATION_PAGE_TEXTS, DESTINATION_TEXTS, type DestinationTexts } from "@/modules/destinations/destination.texts";
import { readTexts } from "@/modules/destinations/page-texts";
import { imageAltsSchema, pointSchema, readJson, type ContentLocale, type ImageAlts } from "@/modules/shared/content.schema";
import type { DestinationDTO } from "@/types/entities";
import { imageSrc, type GalleryItem } from "@/types/images";
import type { LngLat } from "@/utils/geo";
import { toImageList } from "@/utils/images";
import { galleryRefs } from "../experiences/map/map-model";
import type { PlaceRow } from "../site/place";
import { toFormPath, toTextPayload, withFiles, type PageModel } from "./page-form/page-model";

/** State of the form of a destination, and what it sends to the API. */

export type DestinationForm = {
  texts: Record<ContentLocale, DestinationTexts>;
  gallery: GalleryItem[];
  /** Descriptions of the photos, by id of gallery item. */
  alts: ImageAlts;
  position: LngLat | null;
  experienceIds: string[];
  slug: string;
};

const NAME = "name";

const toForm = (saved?: DestinationDTO): DestinationForm => ({
  texts: readTexts(DESTINATION_TEXTS, NAME, saved),
  gallery: toImageList(saved?.images).map((url) => ({ id: url, kind: "existing", url })),
  alts: readJson(imageAltsSchema, saved?.imageAlts, {}),
  position: readJson(pointSchema.nullable(), saved?.position, null),
  experienceIds: (saved?.experiences ?? []).map(({ id }) => id),
  slug: saved?.slug ?? "",
});

/** The descriptions of the photos that are in the gallery, by the name that `nameOf` gives to each photo. */
function describedPhotos({ gallery, alts }: DestinationForm, nameOf: (item: GalleryItem, index: number) => string): ImageAlts {
  return Object.fromEntries(
    gallery.flatMap((item, index) => {
      const written = Object.entries(alts[item.id] ?? {}).flatMap(([locale, text]) => (text?.trim() ? [[locale, text.trim()]] : []));
      return written.length > 0 ? [[nameOf(item, index), Object.fromEntries(written)]] : [];
    }),
  );
}

function toPayload(form: DestinationForm) {
  const refs = galleryRefs(form.gallery);
  return {
    ...toTextPayload(DESTINATION_TEXTS, NAME, form.texts),
    images: [...refs.values()],
    imageAlts: describedPhotos(form, ({ id }) => refs.get(id) ?? id),
    position: form.position,
    // Ticked again after having been unticked, an experience changes nothing.
    experienceIds: form.experienceIds.toSorted(),
    slug: form.slug || undefined,
  };
}

/** The photos come from the dashboard itself; a new one has no address yet. */
const checkedSchema = createDestinationSchema.omit({ images: true });

export const DESTINATION: PageModel<DestinationForm, DestinationDTO> = {
  kind: "destination",
  specs: DESTINATION_TEXTS,
  pageTexts: DESTINATION_PAGE_TEXTS,
  nameOf: ({ name }) => name,
  isOnline: ({ published }) => published,
  toForm,
  toPayload,
  issuesOf(form) {
    const candidate = { ...toPayload(form), imageAlts: describedPhotos(form, (_item, index) => `/${index}`) };
    const result = checkedSchema.safeParse(candidate, { reportInput: true });
    return (result.error?.issues ?? []).map((issue) => {
      const [root, photo, ...rest] = issue.path;
      const isPhoto = root === "imageAlts" && photo !== undefined;
      return { issue, path: isPhoto ? ["gallery", String(photo).slice(1), ...rest].join(".") : toFormPath(DESTINATION_TEXTS, NAME, form.texts, issue.path) };
    });
  },
  needsOf({ texts, gallery }) {
    const missing = destinationNeeds(texts.en, gallery);
    return DESTINATION_NEEDS.map((need) => ({ need, path: need === "images" ? "gallery" : `texts.en.${need}`, isDone: !missing.includes(need) }));
  },
  filesOf: ({ gallery }) => gallery.flatMap((item) => (item.kind === "new" ? [item.file] : [])),
  toBody: (form, data) => withFiles(data, "photos", DESTINATION.filesOf(form)),
  publication: (published) => ({ published }),
};

/** Whether some texts that are stored cannot be read (changed by hand): the form shows them empty. */
export const isUnreadable = ({ translations }: DestinationDTO) => !destinationTranslationsSchema.safeParse(translations ?? {}).success;

/** What the site would read if the form were saved now. A new photo keeps the address that it has in this browser. */
export function toPlaceRow(form: DestinationForm, saved?: DestinationDTO): PlaceRow {
  const payload = toPayload(form) as unknown as PlaceRow;
  return {
    ...payload,
    id: saved?.id ?? "preview",
    slug: form.slug || "preview",
    images: form.gallery.map(imageSrc),
    imageAlts: describedPhotos(form, imageSrc),
    experiences: form.experienceIds.map((id) => ({ id })),
    guides: saved?.guides,
    publishedAt: saved?.publishedAt ?? null,
    updatedAt: saved?.updatedAt ?? new Date(0).toISOString(),
  };
}
