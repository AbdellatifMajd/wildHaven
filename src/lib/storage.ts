import { mkdir, unlink, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { z } from "zod";

export const imageSchema = z
  .file()
  .min(1)
  .max(4 * 1024 * 1024)
  .mime(["image/jpeg", "image/png", "image/webp"]);

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export const UPLOAD_FOLDERS = ["blogs", "experiences"] as const;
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

export async function uploadImage(file: File, folder: UploadFolder) {
  imageSchema.parse(file);

  const name = `${randomUUID()}.${extensions[file.type]}`;
  await mkdir(uploadPath(folder), { recursive: true });
  await writeFile(uploadPath(folder, name), Buffer.from(await file.arrayBuffer()));

  return `/uploads/${folder}/${name}`;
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
