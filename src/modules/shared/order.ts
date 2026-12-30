import { z } from "zod";
import { AppError } from "@/lib/errors";

/** The order of a list on the public site, as the dashboard changes it: every id, the first one first. */
export const orderSchema = z.object({ ids: z.array(z.string().min(1).max(191)).min(1).max(1000) });

/** What a change of order reads and writes. `updatedAt` goes back as it was: the page itself did not change. */
export type Place = { id: string; sortOrder: number; updatedAt: Date };

/** Room left between two places, so that a page saved from its own form can still go between them. */
const STEP = 10;

/**
 * The places to write to put `rows` in the order of `ids`: only those that change. Refused when
 * somebody added or deleted one meanwhile: the list on the screen is no longer the right one.
 */
export function newPlaces(rows: readonly Place[], ids: readonly string[]): Place[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const ordered = [...new Set(ids)].flatMap((id) => byId.get(id) ?? []);
  if (ordered.length !== rows.length || ids.length !== rows.length) {
    throw new AppError(409, "CONFLICT", "La liste a changé entre-temps : rechargez la page, puis recommencez");
  }
  return ordered
    .map(({ id, updatedAt }, index) => ({ id, updatedAt, sortOrder: (index + 1) * STEP }))
    .filter(({ id, sortOrder }) => byId.get(id)?.sortOrder !== sortOrder);
}
