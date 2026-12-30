import { randomInt } from "node:crypto";
import { readdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { resolveUpload, type UploadFolder } from "@/lib/storage";
import { imagePath } from "@/utils/image-path";
import type { ContentKind } from "../assistant.schema";

const FOLDERS: Readonly<Record<ContentKind, UploadFolder>> = { experience: "experiences", destination: "destinations", guide: "blogs" };

/** The photos that came with the first website (statically scoped, like the uploads of src/lib/storage.ts). */
const SITE_PHOTOS = path.join(process.cwd(), "public", "images", "photos");
const SITE_PREFIX = "/images/photos/";

/** The file of a saved photo: found in a list of files, never made from the path that was received. */
async function fileOf(kind: ContentKind, url: string) {
  if (!imagePath(FOLDERS[kind]).safeParse(url).success) return null;
  if (!url.startsWith(SITE_PREFIX)) return resolveUpload(url.split("/").slice(2));
  const name = (await readdir(SITE_PHOTOS)).find((file) => file === url.slice(SITE_PREFIX.length));
  return name ? path.join(SITE_PHOTOS, name) : null;
}

const LONG_SIDE = 1024;

/** A saved photo as the model receives it: small, and without the place and the date that its file may hold. Null when it cannot be read. */
export async function readPhoto(kind: ContentKind, url: string): Promise<string | null> {
  const file = await fileOf(kind, url);
  if (!file) return null;
  try {
    const photo = await sharp(file)
      .rotate()
      .resize({ width: LONG_SIDE, height: LONG_SIDE, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer();
    return photo.toString("base64");
  } catch {
    return null;
  }
}

/* ---------- the test picture ---------- */

const COLOURS = { red: "#e01010", green: "#109030", blue: "#1040e0", yellow: "#ffe000", black: "#000000" } as const;
const NAMES = Object.keys(COLOURS) as (keyof typeof COLOURS)[];
const SIDE = 200;

/**
 * Three squares whose colours are drawn by lot. Some servers drop the pictures without a word when
 * their model cannot see: it would then describe photos that it never saw.
 */
export async function testPicture() {
  const colours = Array.from({ length: 3 }, () => NAMES[randomInt(NAMES.length)]);
  const squares = await Promise.all(
    colours.map((name) => sharp({ create: { width: SIDE - 40, height: SIDE - 40, channels: 3, background: COLOURS[name] } }).png().toBuffer()),
  );
  const picture = await sharp({ create: { width: SIDE * 3, height: SIDE, channels: 3, background: "#ffffff" } })
    .composite(squares.map((input, index) => ({ input, left: index * SIDE + 20, top: 20 })))
    .jpeg({ quality: 90 })
    .toBuffer();
  return { base64: picture.toString("base64"), colours };
}
