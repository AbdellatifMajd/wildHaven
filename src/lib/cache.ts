import { setTimeout as wait } from "node:timers/promises";
import { revalidateTag } from "next/cache";
import { after } from "next/server";

/** Tags of the cached data read by the public site (src/components/site/data.ts). */
export const CACHE_TAGS = {
  experiences: "experiences",
  destinations: "destinations",
  guides: "guides",
  team: "team",
  reviews: "reviews",
  settings: "settings",
} as const;

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

/** Longer than it takes to make a page. */
const PAGE_TIME = 5_000;

/**
 * Call after a dashboard change that the public site shows. `expire: 0`: the
 * next visitor gets the new content (no stale page), which is what an admin
 * checking their edit expects. Traffic is low enough for a blocking refresh.
 *
 * Then a second time: a page that was being made during the change has the former content, and Next.js
 * would keep it, because it dates a page from the moment it is finished.
 */
export function refreshPublicSite(tag: CacheTag) {
  const refresh = () => revalidateTag(tag, { expire: 0 });
  refresh();
  after(() => wait(PAGE_TIME).then(refresh));
}
