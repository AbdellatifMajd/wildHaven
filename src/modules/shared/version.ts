import { AppError } from "@/lib/errors";

/**
 * A form is opened on one version of a page (its `updatedAt`) and never saves over a newer one:
 * CHANGED then says so. The actions of the lists send no date: they change one thing, whatever the
 * version.
 */

const changed = () => new AppError(409, "CHANGED", "Cette fiche a changé depuis son ouverture : rien n'a été enregistré");

/** Before anything else is checked: what is typed on a former version could be refused for a wrong reason. */
export function checkVersion({ updatedAt }: { updatedAt: Date }, openedAt?: string) {
  if (openedAt && updatedAt.getTime() !== Date.parse(openedAt)) throw changed();
}

/**
 * The same check, for the first `updateMany` of the transaction that saves: it takes the row, so that
 * of two saves sent together only one finds the date it was opened with.
 */
export const ofVersion = (id: string, openedAt: string) => ({
  where: { id, updatedAt: new Date(openedAt) },
  data: { updatedAt: new Date() },
});

export function checkTaken({ count }: { count: number }) {
  if (count === 0) throw changed();
}
