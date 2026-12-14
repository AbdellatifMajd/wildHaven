/**
 * Public site address for links from the dashboard ("View website"). Without
 * NEXT_PUBLIC_SITE_URL (development, one host), the site is served on the same origin.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

export const siteHref = (path = "/") => `${SITE_URL}${path}`;
