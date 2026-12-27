import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { z } from "zod";

export const imageSchema = z
  .file()
  .min(1, "Image vide")
  .max(4 * 1024 * 1024, "Image trop lourde (4 Mo au maximum)")
  .mime(["image/jpeg", "image/png", "image/webp"], "Format d'image non accepté (JPG, PNG ou WEBP)");

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const UPLOAD_FOLDERS = ["blogs", "experiences", "site"] as const;
export type UploadFolder = (typeof UPLOAD_FOLDERS)[number];

/**
 * Uploads live outside public/: files added after `next build` are not served
 * from public/ by `next start`. They are served by src/app/uploads/[...path]
 * under the same `/uploads/<folder>/<file>` URLs that are stored in the database.
 * To keep them on a persistent volume, make `storage/` a symlink to it. The path
 * is statically scoped so that the build does not trace the whole project.
 */
const uploadPath = (folder: UploadFolder, name?: string) =>
  name ? path.join(process.cwd(), "storage", "uploads", folder, name) : path.join(process.cwd(), "storage", "uploads", folder);

const FILE_NAME = /^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/;

export const CONTENT_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

/** Absolute path of `/uploads/<folder>/<file>` segments, or null if they are not a stored upload. */
export function resolveUpload(segments: readonly string[]) {
  const [folder, name, ...rest] = segments;
  if (rest.length > 0 || !(UPLOAD_FOLDERS as readonly string[]).includes(folder) || !FILE_NAME.test(name ?? "")) {
    return null;
  }
  return uploadPath(folder as UploadFolder, name);
}

/** A valid image and the URL it will have: nothing is written before `withUploads`. */
export type PendingUpload = { file: File; folder: UploadFolder; name: string; url: string };

export function pendingUpload(file: File, folder: UploadFolder): PendingUpload {
  const name = `${randomUUID()}.${extensions[file.type]}`;
  return { file, folder, name, url: `/uploads/${folder}/${name}` };
}

async function writeUpload({ file, folder, name }: PendingUpload) {
  await mkdir(uploadPath(folder), { recursive: true });
  await writeFile(uploadPath(folder, name), Buffer.from(await file.arrayBuffer()));
}

/**
 * Writes the new files, then runs `save`, which stores their URLs. If either fails, only
 * these new files are deleted: the stored entity still refers to its previous ones.
 */
export async function withUploads<T>(uploads: readonly PendingUpload[], save: () => Promise<T>) {
  try {
    for (const upload of uploads) await writeUpload(upload);
    return await save();
  } catch (error) {
    await deleteUploads(uploads.map(({ url }) => url));
    throw error;
  }
}

export async function uploadImage(file: File, folder: UploadFolder) {
  const upload = pendingUpload(imageSchema.parse(file), folder);
  await writeUpload(upload);
  return upload.url;
}

/** Deletes uploaded files by URL (`/uploads/<folder>/<file>`); other paths are ignored. */
export async function deleteUploads(urls: readonly string[]) {
  await Promise.allSettled(
    urls.map((url) => {
      const [prefix, ...segments] = url.split("/").filter(Boolean);
      const file = prefix === "uploads" ? resolveUpload(segments) : null;
      return file ? unlink(file) : Promise.resolve();
    }),
  );
}
