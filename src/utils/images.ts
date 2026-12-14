/**
 * Upload constraints mirrored from the backend:
 * - `imageSchema` in src/lib/storage.ts: JPG/PNG/WEBP, 1 byte to 4 MB per file;
 * - src/proxy.ts runs on /api/admin/* and Next.js buffers at most 10 MB of a
 *   proxied request body (`proxyClientMaxBodySize` default). A larger multipart
 *   body would be silently truncated, so the whole upload stays under that limit.
 */
export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const ACCEPTED_IMAGE_INPUT = ACCEPTED_IMAGE_TYPES.join(",");
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const MAX_REQUEST_FILES_BYTES = 9.5 * 1024 * 1024;

export type ImageFileError = "type" | "size" | "empty";

export function checkImageFile(file: File): ImageFileError | null {
  if (!(ACCEPTED_IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size === 0) return "empty";
  if (file.size > MAX_IMAGE_BYTES) return "size";
  return null;
}

/** Normalises a Json column holding a list of strings (`images`, `itinerary`). */
export function toStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

/** Normalises the `images` Json column to a list of paths. */
export const toImageList = toStringList;

/** Local preview URL for a file selected in the browser. Revoke with `revokePreview`. */
export const createPreview = (file: File) => URL.createObjectURL(file);
export const revokePreview = (url: string) => URL.revokeObjectURL(url);
