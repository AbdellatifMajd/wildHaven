/** The types that the server keeps (`imageSchema` in src/lib/storage.ts). */
const KEPT_TYPES: readonly string[] = ["image/jpeg", "image/png", "image/webp"];

/**
 * What a file dialog offers. On a computer, HEIC files too: the message about them can then be
 * read. An iPhone gives a JPG by itself, as long as HEIC is not asked for.
 */
export const PHOTO_FILES = KEPT_TYPES.join(",");
export const PHOTO_FILES_ON_COMPUTER = `${PHOTO_FILES},.heic,.heif`;

/**
 * Most that the new photos of one request can weigh. Next.js cuts a request that goes through
 * src/proxy.ts at 10 MB (`proxyClientMaxBodySize`), texts and map included.
 */
export const MAX_REQUEST_FILES_BYTES = 9 * 1024 * 1024;

/** Long side of the photos that are sent, as in src/lib/clean-image.ts: the site never asks for more. */
const LONG_SIDE = 2560;
/** A photo that is not larger is sent as it is up to this weight. */
const LIGHT_BYTES = 1024 * 1024;

type Size = { width: number; height: number };

/** The size of a photo once its long side is brought back to `LONG_SIDE`. A smaller one is never enlarged. */
export function fittedSize({ width, height }: Size): Size {
  const ratio = Math.min(1, LONG_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

/** Whether a photo needs nothing done to it: small, light, and of a type that the server keeps. */
export const isReady = ({ type, size }: Pick<File, "type" | "size">, { width, height }: Size) =>
  KEPT_TYPES.includes(type) && size <= LIGHT_BYTES && Math.max(width, height) <= LONG_SIDE;

/** "IMG_1.HEIC" -> "IMG_1.webp" */
export const renamed = (name: string, type: string) => `${name.replace(/\.[^.]+$/, "")}.${type === "image/webp" ? "webp" : "jpg"}`;

/** The photos that still fit in the request, in their order, and the ones to add after a save. */
export function splitByRoom<P extends Pick<File, "size">>(photos: readonly P[], usedBytes: number) {
  const fitting: P[] = [];
  const left: P[] = [];
  let total = usedBytes;
  for (const photo of photos) {
    if (total + photo.size > MAX_REQUEST_FILES_BYTES) left.push(photo);
    else {
      total += photo.size;
      fitting.push(photo);
    }
  }
  return { fitting, left };
}

/** Why a file cannot be used: not a photo, a format that this browser cannot read, a damaged file. */
export type PhotoProblem = "type" | "heic" | "unreadable";

/** The format of the iPhone: only Safari reads it. Windows does not know its type. */
const isHeic = ({ type, name }: File) => /^image\/hei[cf]/.test(type) || /\.hei[cf]$/i.test(name);

/** Reads a photo the way it is looked at: the browser applies the orientation written by the camera. */
async function readPhoto(file: File) {
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    return image;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/** Draws a photo at another size and writes it again, without what the camera noted in it (place, date). */
async function compress(image: HTMLImageElement, { width, height }: Size) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return null;
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, width, height);
  const webp = await toBlob(canvas, "image/webp", 0.8);
  if (webp?.type === "image/webp") return webp;
  // Safari cannot write WebP. A JPG has no transparency: white takes its place.
  context.globalCompositeOperation = "destination-over";
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  return toBlob(canvas, "image/jpeg", 0.85);
}

/**
 * A photo ready to be sent: a large or heavy one is made smaller, the others are left as they
 * are. Only in a browser; the dashboard and the form of the travellers use it.
 */
export async function preparePhoto(file: File): Promise<File | PhotoProblem> {
  const isPhoto = (file.type.startsWith("image/") && file.type !== "image/svg+xml") || isHeic(file);
  if (!isPhoto) return "type";
  const image = await readPhoto(file);
  if (!image) return isHeic(file) ? "heic" : "unreadable";
  const size = { width: image.naturalWidth, height: image.naturalHeight };
  if (isReady(file, size)) return file;

  const blob = await compress(image, fittedSize(size));
  if (!blob) return "unreadable";
  // A photo can already be as light as it gets.
  if (blob.size >= file.size && KEPT_TYPES.includes(file.type)) return file;
  return new File([blob], renamed(file.name, blob.type), { type: blob.type, lastModified: file.lastModified });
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
