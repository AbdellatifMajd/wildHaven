import { readFile } from "node:fs/promises";
import path from "node:path";
import { CONTENT_TYPES, resolveUpload } from "@/lib/storage";

type Ctx = { params: Promise<{ path: string[] }> };

const notFound = () => new Response("Not found", { status: 404 });

/**
 * Serves the files written by `uploadImage` (src/lib/storage.ts). File names
 * are random UUIDs that never change, so browsers may cache them for a year.
 */
export async function GET(_req: Request, { params }: Ctx) {
  const file = resolveUpload((await params).path);
  if (!file) return notFound();

  try {
    const body = await readFile(file);
    return new Response(body, {
      headers: {
        "Content-Type": CONTENT_TYPES[path.extname(file).slice(1)] ?? "application/octet-stream",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return notFound();
  }
}
