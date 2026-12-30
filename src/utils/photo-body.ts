import type { ImageValue } from "@/types/images";
import { toFormData } from "./form-data";

/** Body of a request whose content has one photo, as src/modules/shared/photo-form.ts reads it: JSON, or multipart with a new file. */
export const withPhoto = <T extends object>(data: T, photo: ImageValue | null): T | FormData =>
  photo?.kind === "new" ? toFormData({ data: JSON.stringify(data) }, { photo: photo.file }) : data;
