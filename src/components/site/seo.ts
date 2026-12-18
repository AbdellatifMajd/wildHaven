import type { Metadata } from "next";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { BRAND, HOME_SLIDES } from "./content";
import type { Trip } from "./data";
import { tripPath } from "./format";

/**
 * Search engine helpers of the public site: page metadata (canonical URL, Open
 * Graph, Twitter card) and JSON-LD structured data (rendered by ./json-ld.tsx).
 */

/** Public site URL without the trailing slash, e.g. "https://wildheaven.ma". */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** "/treks" -> "https://wildheaven.ma/treks" (JSON-LD and the sitemap need full URLs). */
export const absoluteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

const LOCALE = "en_GB";

/** Cuts a text at a word boundary so search results show it whole (about 155 characters). */
export function trimDescription(text: string, max = 155) {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const end = cut.lastIndexOf(" ");
  return `${(end > max * 0.6 ? cut.slice(0, end) : cut).replace(/[\s,;:.·-]+$/, "")}…`;
}

type PageSeo = {
  /** Page title without the brand (the layout's template adds "| Wild Heaven"). */
  title: string;
  description: string;
  /** Canonical path, e.g. "/treks". Query strings are never part of it. */
  path: string;
  image: { src: string; alt?: string };
  /** Home page: the title already names the brand and is used as is. */
  absoluteTitle?: boolean;
};

/**
 * Metadata of a public page. Next.js replaces a parent's `openGraph` object
 * instead of merging it, so every page sets site name, locale, type and URL here.
 */
export function pageMetadata({ title, description, path, image, absoluteTitle = false }: PageSeo): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${BRAND}`;
  const images = [{ url: image.src, alt: image.alt || undefined }];
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { siteName: BRAND, locale: LOCALE, type: "website", url: path, title: fullTitle, description, images },
    twitter: { card: "summary_large_image", title: fullTitle, description, images },
  };
}

/** Metadata of a trip page: the dashboard's SEO fields first, then the trip's own texts and photo. */
export function tripMetadata(trip: Trip): Metadata {
  const image = trip.ogImage || trip.photo?.src || HOME_SLIDES[0].src;
  return pageMetadata({
    title: trip.metaTitle || trip.title,
    description: trimDescription(trip.metaDescription || trip.summary),
    path: tripPath(trip),
    image: { src: image, alt: trip.photo && image === trip.photo.src ? trip.photo.alt : undefined },
  });
}

/* ---------- JSON-LD (schema.org) ---------- */

const ORGANIZATION_ID = absoluteUrl("/#organization");

/** Short reference to the business, for the pages other than the home page. */
const PROVIDER = { "@type": "TravelAgency", "@id": ORGANIZATION_ID, name: BRAND, url: absoluteUrl("/") };

/** The business, with the contact details stored in the dashboard's settings. */
export function organizationSchema(settings: SiteSettingsData) {
  return {
    "@context": "https://schema.org",
    ...PROVIDER,
    logo: absoluteUrl("/apple-icon"),
    image: absoluteUrl(HOME_SLIDES[0].src),
    ...(settings.email && { email: settings.email }),
    ...(settings.phones.length > 0 && { telephone: settings.phones[0] }),
    ...(settings.place && { address: settings.place }),
  };
}

/** Breadcrumb trail, from the home page to the current page. */
export function breadcrumbSchema(items: readonly { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** A trip, without offers: prices are not published on the site (owner's choice). */
export function tripSchema(trip: Trip) {
  const images = trip.images.length > 0 ? trip.images : trip.photo ? [trip.photo.src] : [];
  return {
    "@context": "https://schema.org",
    "@type": "TouristTrip",
    name: trip.title,
    description: trip.summary,
    url: absoluteUrl(tripPath(trip)),
    ...(images.length > 0 && { image: images.map(absoluteUrl) }),
    ...(trip.itinerary.length > 0 && {
      itinerary: {
        "@type": "ItemList",
        numberOfItems: trip.itinerary.length,
        itemListElement: trip.itinerary.map((day, index) => ({ "@type": "ListItem", position: index + 1, name: day })),
      },
    }),
    provider: PROVIDER,
  };
}
