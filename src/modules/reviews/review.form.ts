import { z } from "zod";
import { AppError } from "@/lib/errors";
import { imageSchema, pendingUpload } from "@/lib/storage";
import { visitorLocaleSchema } from "@/modules/bookings/visitor.schema";
import { PHOTOS_MAX } from "@/modules/testimonials/testimonial.rules";
import { reviewSchema } from "@/modules/testimonials/testimonial.schema";
import { HONEYPOT_FIELD } from "@/utils/honeypot";

/** Multipart body of POST /api/reviews/<token>: the fields as text, and the photos (`photos`, repeated). */
const formSchema = reviewSchema.extend({
  rating: z.coerce.number().pipe(reviewSchema.shape.rating),
  /** Language of the page, so of the text. */
  locale: visitorLocaleSchema,
  /** The box ticked under the form: without it nothing may be published. */
  agreed: z.literal("yes"),
  photos: z.array(imageSchema).max(PHOTOS_MAX),
});
export type ReviewInput = Omit<z.infer<typeof formSchema>, "agreed" | "photos">;

/** The review, and its photos to write once the link is known to be free. */
export function readReviewForm(form: FormData) {
  if (form.get(HONEYPOT_FIELD)) throw new AppError(400, "REJECTED", "Requête refusée");
  const parsed = formSchema.parse({ ...Object.fromEntries(form), photos: form.getAll("photos") });
  const { authorName, country, rating, content, locale } = parsed;
  return {
    review: { authorName, country, rating, content, locale } satisfies ReviewInput,
    uploads: parsed.photos.map((file) => pendingUpload(file, "reviews")),
  };
}
