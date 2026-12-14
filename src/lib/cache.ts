import { revalidateTag } from "next/cache";

/** Tags of the cached data read by the public site (src/components/site/data.ts). */
export const CACHE_TAGS = {
  experiences: "experiences",
  settings: "settings",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/**
 * Call after a dashboard change that the public site shows. `expire: 0`: the
 * next visitor gets the new content (no stale page), which is what an admin
 * checking their edit expects. Traffic is low enough for a blocking refresh.
 */
export function refreshPublicSite(tag: CacheTag) {
  revalidateTag(tag, { expire: 0 });
}
