/**
 * Photos that somebody can take back: those of a review and of a member of the team. next/image keeps its resized
 * copies even once the file is deleted, so these photos are stored small (lib/storage.ts) and shown as they are:
 * deleting the file deletes the photo.
 */
export const PERSONAL_FOLDERS: readonly string[] = ["reviews", "team"];

/** For `unoptimized` of next/image. A photo just chosen in the browser (`blob:`) is not on the server yet. */
export const isShownAsIs = (src: string) =>
  src.startsWith("blob:") || PERSONAL_FOLDERS.some((folder) => src.startsWith(`/uploads/${folder}/`));
