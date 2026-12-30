import type { Metadata } from "next";
import type { SiteSettingsData } from "@/modules/settings/settings.schema";
import { telHref } from "@/utils/phone";
import { stripHtml } from "@/utils/text";
import { ABOUT_PHOTO, BRAND, HOME_PHOTO } from "./content";
import { guidePath, placePath, tripPath, tripSteps } from "./format";
import { guideSummary, type Guide } from "./guide";
import { DEFAULT_LOCALE, getDictionary, LOCALES, localePath, photoOf, type Locale } from "./i18n";
import type { Place } from "./place";
import { guideTitle, pageDescription, placeTitle, regionName, tripDescription, tripTitle } from "./seo-text";
import type { Member } from "./team";
import type { Trip } from "./trip";

/**
 * Search engine helpers of the public site: page metadata (canonical URL, languages, Open Graph,
 * Twitter card) and JSON-LD structured data (rendered by ./json-ld.tsx). All of it comes from the
 * published data. Structured data only says what the visitor reads on the page: no price, no rating.
 */

/** Public site URL without the trailing slash, e.g. "https://wildhaven.ma". */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

/** "/treks" -> "https://wildhaven.ma/treks" (JSON-LD and the sitemap need full URLs). */
export const absoluteUrl = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;

/**
 * hreflang links of a page: its URL in every language in which it is really written, English as
 * x-default. None for a page that has only one. `path` is the English path ("/treks"); relative
 * URLs resolve against `metadataBase`.
 */
export function languageAlternates(
  path: string,
  languages: readonly Locale[] = LOCALES,
  toUrl: (url: string) => string = (url) => url,
) {
  if (languages.length < 2) return undefined;
  return Object.fromEntries([
    ...languages.map((locale) => [locale, toUrl(localePath(locale, path))]),
    ["x-default", toUrl(localePath(DEFAULT_LOCALE, path))],
  ]);
}

/**
 * Photo of a link shared in a message or on a social network: a JPEG of 1,280 px at most, made from
 * the original. WhatsApp shows no picture when the file is heavy.
 */
const sharedPhoto = (src: string) => `/_next/image?url=${encodeURIComponent(src)}&w=1280&q=75`;

type PageSeo = {
  locale: Locale;
  /** Whole title, with the brand when there is room for it (./seo-text.ts). */
  title: string;
  description: string;
  /** English path, e.g. "/treks" (the canonical URL adds the language). Query strings are never part of it. */
  path: string;
  image: { src: string; alt?: string };
  /** Languages in which the page is really written: all of them, unless its texts come from the dashboard. */
  languages?: readonly Locale[];
  /** Dates of a travel guide. */
  article?: { publishedTime?: string; modifiedTime?: string };
};

/**
 * Metadata of a public page. Next.js replaces a parent's `openGraph` object
 * instead of merging it, so every page sets site name, locale, type and URL here.
 *
 * A page that is not translated yet names the English page as the original. It has no `noindex`:
 * the two signals contradict each other, and the canonical link is the one that Google asks for.
 */
export function pageMetadata({ locale, title, description, path, image, languages = LOCALES, article }: PageSeo): Metadata {
  const isWritten = languages.includes(locale);
  const url = localePath(isWritten ? locale : DEFAULT_LOCALE, path);
  const images = [{ url: sharedPhoto(image.src), alt: image.alt || undefined }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages: isWritten ? languageAlternates(path, languages) : undefined },
    openGraph: {
      siteName: BRAND,
      locale: getDictionary(locale).ogLocale,
      alternateLocale: languages.filter((other) => other !== locale).map((other) => getDictionary(other).ogLocale),
      ...(article ? { type: "article", ...article } : { type: "website" }),
      url,
      title,
      description,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** For a page without a photo of its own. */
const homePhoto = (locale: Locale) => photoOf(getDictionary(locale), HOME_PHOTO);

/** Metadata of a trip page: the dashboard's search texts first, then the trip's own facts and photo. */
export function tripMetadata(trip: Trip, locale: Locale, destination?: string): Metadata {
  const isOwnPhoto = trip.ogImage && trip.ogImage !== trip.photo?.src;
  return pageMetadata({
    locale,
    title: tripTitle(trip, locale, destination),
    description: tripDescription(trip, locale),
    path: tripPath(trip, DEFAULT_LOCALE),
    image: isOwnPhoto ? { src: trip.ogImage } : (trip.photo ?? homePhoto(locale)),
    languages: trip.languages,
  });
}

/** Metadata of a destination. `offers`: the kinds of trips published there. */
export const placeMetadata = (place: Place, locale: Locale, offers: { treks: boolean; excursions: boolean }) =>
  pageMetadata({
    locale,
    title: placeTitle(place, offers, locale),
    description: pageDescription(place.metaDescription, stripHtml(place.description)),
    path: placePath(place, DEFAULT_LOCALE),
    image: place.photo ?? homePhoto(locale),
    languages: place.languages,
  });

export const guideMetadata = (guide: Guide, locale: Locale) =>
  pageMetadata({
    locale,
    title: guideTitle(guide),
    description: pageDescription(guide.metaDescription, guideSummary(guide)),
    path: guidePath(guide, DEFAULT_LOCALE),
    image: guide.photo ?? homePhoto(locale),
    languages: guide.languages,
    article: { publishedTime: guide.publishedAt ?? undefined, modifiedTime: guide.changedAt },
  });

/* ---------- JSON-LD (schema.org) ---------- */

const CONTEXT = { "@context": "https://schema.org" };
const ORGANIZATION_ID = absoluteUrl("/#organization");

/** The business, as the other pages name it: not every reader follows the `@id` to the home page. */
const BUSINESS = { "@type": "TravelAgency", "@id": ORGANIZATION_ID, name: BRAND, url: absoluteUrl("/") };

/** The business, with the contact details stored in the dashboard's settings. Nothing is guessed: no street, no postcode. */
function organization(settings: SiteSettingsData, locale: Locale) {
  const [town] = settings.place.split(",");
  const [phone] = settings.phones;
  const profiles = Object.values(settings.profiles).filter(Boolean);
  return {
    ...BUSINESS,
    logo: absoluteUrl("/apple-icon"),
    image: absoluteUrl(HOME_PHOTO.src),
    ...(settings.email && { email: settings.email }),
    ...(phone && { telephone: telHref(phone).replace("tel:", "") }),
    ...(town.trim() && { address: { "@type": "PostalAddress", addressLocality: town.trim(), addressCountry: "MA" } }),
    areaServed: { "@type": "Place", name: regionName(locale) },
    ...(profiles.length > 0 && { sameAs: profiles }),
  };
}

/** Home page: the business, and the name of the site on the only page where Google reads it, "/". */
export function homeSchema(settings: SiteSettingsData, locale: Locale) {
  const website = {
    "@type": "WebSite",
    "@id": absoluteUrl("/#website"),
    name: BRAND,
    url: absoluteUrl("/"),
    inLanguage: LOCALES,
    publisher: { "@id": ORGANIZATION_ID },
  };
  return { ...CONTEXT, "@graph": [...(locale === DEFAULT_LOCALE ? [website] : []), organization(settings, locale)] };
}

/** Breadcrumb trail, from the home page to the current page. */
export function breadcrumbSchema(items: readonly { name: string; path: string }[]) {
  return {
    ...CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

/** The days of a trip ("Day 1" and its text), or the moments of a one-day trip. */
function tripPlan(trip: Trip, locale: Locale) {
  const { day } = getDictionary(locale).trip;
  const plan =
    trip.days > 1
      ? trip.itinerary.map((text, index) => ({ name: day(index + 1), text }))
      : tripSteps(trip).map(({ title, text }) => ({ name: title || text, text: title ? text : "" }));
  return plan.flatMap(({ name, text }, index) =>
    text || trip.days === 1
      ? [{ "@type": "ListItem", position: index + 1, name: oneLine(name), ...(text && { description: oneLine(text) }) }]
      : [],
  );
}

/** A trip in `locale`, without offers: prices are not published on the site (owner's choice). */
export function tripSchema(trip: Trip, locale: Locale) {
  const url = absoluteUrl(tripPath(trip, locale));
  const plan = tripPlan(trip, locale);
  return {
    ...CONTEXT,
    "@type": "TouristTrip",
    "@id": `${url}#trip`,
    name: trip.title,
    description: oneLine(trip.summary),
    url,
    ...(trip.photos.length > 0 && { image: trip.photos.map(({ src }) => absoluteUrl(src)) }),
    ...(plan.length > 0 && { itinerary: { "@type": "ItemList", numberOfItems: plan.length, itemListElement: plan } }),
    provider: BUSINESS,
  };
}

/** A destination. Its position is given only when a person confirmed it on the map. */
export function placeSchema(place: Place, locale: Locale) {
  const url = absoluteUrl(placePath(place, locale));
  return {
    ...CONTEXT,
    "@type": "TouristDestination",
    "@id": `${url}#destination`,
    name: place.name,
    description: place.summary,
    url,
    ...(place.photos.length > 0 && { image: place.photos.map(({ src }) => absoluteUrl(src)) }),
    ...(place.position && {
      geo: { "@type": "GeoCoordinates", latitude: place.position[1], longitude: place.position[0] },
    }),
  };
}

/** A member of the team: only those who agreed to appear on the site reach this file. */
const person = (member: Member) => ({
  "@type": "Person",
  name: member.name,
  ...(member.role && { jobTitle: member.role }),
  ...(member.photo && { image: absoluteUrl(member.photo) }),
  ...(member.languages.length > 0 && { knowsLanguage: member.languages }),
  worksFor: { "@id": ORGANIZATION_ID },
});

/** A travel guide, signed by the people whom the page names. */
export function guideSchema(guide: Guide, locale: Locale, { writer, reviewer }: { writer?: Member | null; reviewer?: Member | null } = {}) {
  const url = absoluteUrl(guidePath(guide, locale));
  return {
    ...CONTEXT,
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: guide.title,
    description: guideSummary(guide),
    inLanguage: guide.languages.includes(locale) ? locale : DEFAULT_LOCALE,
    ...(guide.photo && { image: absoluteUrl(guide.photo.src) }),
    ...(guide.publishedAt && { datePublished: guide.publishedAt }),
    dateModified: guide.changedAt,
    author: writer ? person(writer) : BUSINESS,
    publisher: BUSINESS,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
      ...(reviewer && { reviewedBy: person(reviewer) }),
      ...(reviewer && guide.reviewedAt && { lastReviewed: guide.reviewedAt.slice(0, 10) }),
    },
  };
}

/** The page about the team: the business and its people. */
export const teamSchema = (settings: SiteSettingsData, members: readonly Member[], locale: Locale) => ({
  ...CONTEXT,
  ...organization(settings, locale),
  image: absoluteUrl(ABOUT_PHOTO.src),
  ...(members.length > 0 && { employee: members.map(person) }),
});
