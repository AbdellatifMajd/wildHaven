import { z } from "zod";
import { invalidField } from "@/lib/errors";
import { imageSchema, pendingUpload, type PendingUpload } from "@/lib/storage";

/**
 * Multipart body of POST and PATCH /api/admin/experiences:
 * - `images` (repeated): the new files;
 * - `imageOrder`: the whole gallery in its final order, a JSON array of stored paths and of
 *   "file:<n>" for the n-th new file. A creation may leave it out: files keep their order;
 * - `ogImage`: a file replaces the share image, "" removes it, absent leaves it as it is;
 * - `map`: JSON, where the `image` of a stop may also be "file:<n>", like the paths of
 *   `imageAlts`;
 * - every other field as text (arrays and objects as JSON). Absent: unchanged.
 */
const filesSchema = z.object({
  images: z.array(imageSchema),
  ogImage: z.union([z.literal(""), imageSchema]).optional(),
});

const FILE_FIELDS = ["images", "imageOrder", "ogImage"];

/** Replaces every "file:<n>" of a JSON text with the URL that file will have. */
const withFileUrls = (json: string, files: readonly PendingUpload[]) =>
  json.replace(/"file:(\d+)"/g, (ref, index) => (files[index] ? JSON.stringify(files[index].url) : ref));

/** Line breaks travel as CRLF in a multipart text: back to what was typed. */
const asTyped = (value: FormDataEntryValue | null) =>
  typeof value === "string" ? value.replace(/\r\n/g, "\n") : undefined;

const textField = (form: FormData, name: string) => asTyped(form.get(name));

/** The gallery as JSON, or undefined when the request does not change it. */
function galleryJson(form: FormData, files: readonly PendingUpload[], isUpdate: boolean) {
  const order = textField(form, "imageOrder");
  if (order === undefined) {
    if (files.length === 0) return undefined;
    // Without the order, the stored images would be lost or misplaced: never guess.
    if (isUpdate) throw invalidField("images", "imageOrder est requis pour ajouter des images");
    return JSON.stringify(files.map(({ url }) => url));
  }
  const gallery = withFileUrls(order, files);
  if (files.some(({ url }) => !gallery.includes(url))) {
    throw invalidField("images", "Chaque nouvelle image doit figurer dans imageOrder");
  }
  return gallery;
}

/** Text fields for the form schemas, and the files to write once they are valid. */
export function readExperienceForm(form: FormData, { isUpdate = false } = {}) {
  const { images, ogImage } = filesSchema.parse({
    images: form.getAll("images"),
    ogImage: form.get("ogImage") ?? undefined,
  });
  const files = images.map((file) => pendingUpload(file, "experiences"));
  const share = ogImage ? [pendingUpload(ogImage, "experiences")] : [];
  const withUrls = (name: string) => {
    const json = textField(form, name);
    return json && withFileUrls(json, files);
  };

  return {
    fields: {
      ...Object.fromEntries(
        [...form].filter(([name]) => !FILE_FIELDS.includes(name)).map(([name, value]) => [name, asTyped(value)]),
      ),
      map: withUrls("map"),
      imageAlts: withUrls("imageAlts"),
      images: galleryJson(form, files, isUpdate),
      ogImage: ogImage === "" ? null : share[0]?.url,
    },
    uploads: [...files, ...share],
  };
}
