import { z } from "zod";

/** The experiences that a destination or a travel guide leads to. No server-only import: the forms use it too. */

const idSchema = z.string().min(1).max(191);
export const linksSchema = z.array(idSchema).max(500);

/**
 * A page that exists only tells what was ticked and what was unticked. A destination is also chosen
 * in the form of the experience: a link made there meanwhile stays.
 */
export const linkChangesSchema = z.object({ add: linksSchema, remove: linksSchema });
export type LinkChanges = z.infer<typeof linkChangesSchema>;

export const linkChanges = (before: readonly string[], after: readonly string[]): LinkChanges => ({
  add: after.filter((id) => !before.includes(id)),
  remove: before.filter((id) => !after.includes(id)),
});

export const toIds = (ids: readonly string[]) => ids.map((id) => ({ id }));

/** The same as an update of a relation of the database. */
export const toRelation = ({ add, remove }: LinkChanges) => ({ connect: toIds(add), disconnect: toIds(remove) });
