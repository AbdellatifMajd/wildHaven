import { mkdir, writeFile } from "node:fs/promises";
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

export async function uploadImage(
  file: File,
  folder: "blogs" | "experiences"
) {
  imageSchema.parse(file);

  const name = `${randomUUID()}.${extensions[file.type]}`;
  const directory = path.join(process.cwd(), "public", "uploads", folder);

  await mkdir(directory, { recursive: true });
  await writeFile(
    path.join(directory, name),
    Buffer.from(await file.arrayBuffer())
  );

  return `/uploads/${folder}/${name}`;
}