import sharp from "sharp";
import { invalidField } from "./errors";

/** A 48-megapixel phone photo passes; a small file that unfolds into gigabytes does not. */
const MAX_PIXELS = 50_000_000;
/** Long side kept: the site never asks for more. */
const LONG_SIDE = 2560;

const FORMATS = { jpg: "jpeg", png: "png", webp: "webp" } as const;
export type ImageExtension = keyof typeof FORMATS;

/**
 * The first bytes of a JPG, a PNG or a WebP. The decoder also reads other formats, SVG among them,
 * where a few hundred bytes can ask for minutes of drawing: they never reach it.
 */
const isPhoto = (bytes: Buffer) =>
  bytes.toString("hex", 0, 3) === "ffd8ff" ||
  bytes.toString("hex", 0, 8) === "89504e470d0a1a0a" ||
  (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP");

/**
 * Decodes the photo and writes it again. It proves that the file is a photo (the type sent by
 * the browser proves nothing), removes its EXIF data (GPS position, phone, date) and
 * limits its size. The dashboard already resizes photos in the browser, but a request can
 * be made without it.
 */
async function rewrite(file: File, extension: ImageExtension, longSide: number) {
  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isPhoto(bytes)) throw new Error("Not a photo");
    return await sharp(bytes, { limitInputPixels: MAX_PIXELS })
      .rotate() // the EXIF orientation, before it is dropped
      .resize({ width: longSide, height: longSide, fit: "inside", withoutEnlargement: true })
      .toFormat(FORMATS[extension], extension === "png" ? {} : { quality: 85 })
      .toBuffer();
  } catch {
    throw invalidField("images", "Photo illisible ou trop grande");
  }
}

let last: Promise<unknown> = Promise.resolve();

/** One photo at a time: each one takes a thread of the server, which has four to read all its files. */
export function cleanImage(file: File, extension: ImageExtension, longSide = LONG_SIDE) {
  const image = last.then(() => rewrite(file, extension, longSide));
  last = image.catch(() => undefined);
  return image;
}
