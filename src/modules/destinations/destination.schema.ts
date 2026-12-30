import { z } from "zod";
import { faqSchema, imageAltsSchema, openedAtSchema, pointSchema, slugSchema } from "@/modules/shared/content.schema";
import { imagePath } from "@/utils/image-path";
import { DESTINATION_TEXTS, type DestinationTextField } from "./destination.texts";
import { linkChangesSchema, linksSchema } from "./page-links";
import { translationsSchema } from "./page-texts";

/** No server-only import: the dashboard validates its form with these schemas. */

const text = (field: Exclude<DestinationTextField, "faq">) => z.string().trim().max(DESTINATION_TEXTS[field].max);

const textsSchema = z
  .object({
    name: text("name"),
    description: text("description"),
    faq: faqSchema,
    metaTitle: text("metaTitle"),
    metaDescription: text("metaDescription"),
  })
  .partial();
/** Texts in the other languages: the site shows the English one for a missing text. */
export const destinationTranslationsSchema = translationsSchema(textsSchema);

/** A destination as the dashboard sends it: a draft needs a name only (see ./destination.rules.ts). */
export const createDestinationSchema = textsSchema.extend({
  name: text("name").min(2),
  slug: slugSchema.max(191).optional(),
  translations: destinationTranslationsSchema.optional(),
  /** [longitude, latitude], confirmed on the map; `null` takes the map away. */
  position: pointSchema.nullable().optional(),
  images: z.array(imagePath("destinations")).max(60).optional(),
  imageAlts: imageAltsSchema.optional(),
  experienceIds: linksSchema.optional(),
  published: z.boolean().optional(),
});

export const updateDestinationSchema = createDestinationSchema
  .omit({ experienceIds: true })
  .extend({ experiences: linkChangesSchema, updatedAt: openedAtSchema })
  .partial();

export type CreateDestinationInput = z.infer<typeof createDestinationSchema>;
export type UpdateDestinationInput = z.infer<typeof updateDestinationSchema>;
