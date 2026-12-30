import { readFile } from "node:fs/promises";
import path from "node:path";
import { CONTENT_TYPES, resolveUpload } from "@/lib/storage";
import { PERSONAL_FOLDERS } from "@/utils/personal-photos";

type Ctx = { params: Promise<{ path: string[] }> };

const notFound = () => new Response("Not found", { status: 404 });

/** The name of a file never changes, so its content does not either. */
const FOR_A_YEAR = "public, max-age=31536000, immutable";
/** The photo of a person can be taken back at any time: no browser and no proxy keeps it for long. */
const FOR_AN_HOUR = "public, max-age=3600";

/** Serves the files written by src/lib/storage.ts. */
export async function GET(_req: Request, { params }: Ctx) {
  const segments = (await params).path;
  const file = resolveUpload(segments);
  if (!file) return notFound();

  try {
    const body = await readFile(file);
    return new Response(body, {
      headers: {
        "Content-Type": CONTENT_TYPES[path.extname(file).slice(1)] ?? "application/octet-stream",
        "Cache-Control": PERSONAL_FOLDERS.includes(segments[0]) ? FOR_AN_HOUR : FOR_A_YEAR,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return notFound();
  }
}
