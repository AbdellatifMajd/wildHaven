import assert from "node:assert/strict";
import { test } from "node:test";
import { siteSettingsSchema, type SiteSettingsData } from "@/modules/settings/settings.schema";
import { localizeGuide, toGuideSource } from "./guide";
import { localizePlace, toPlaceSource } from "./place";
import { guideMetadata, guideSchema, homeSchema, placeMetadata, placeSchema, teamSchema, tripMetadata, tripSchema } from "./seo";
import { localizeMember, toMemberSource } from "./team";
import { localizeTrip, toTripSource, type TripRow } from "./trip";

const trip = (locale: "en" | "fr" | "es", changes: Partial<TripRow> = {}) =>
  localizeTrip(
    toTripSource({
      id: "trip",
      slug: "mount-toubkal-trek",
      type: "TOUR",
      title: "Mount Toubkal Trek",
      description: "Four days in the\nToubkal massif.",
      days: 3,
      level: 0,
      startPoint: "Imlil",
      endPoint: null,
      distanceKm: null,
      ascentM: null,
      highlights: null,
      itinerary: ["Drive to Imlil.", "", "Summit."],
      formulas: [],
      included: null,
      extras: null,
      notIncluded: null,
      details: null,
      guideTip: null,
      faq: null,
      images: ["/images/photos/a.jpg"],
      imageAlt: "Three walkers",
      imageAlts: null,
      imagePosition: "50% 50%",
      featured: false,
      metaTitle: null,
      metaDescription: null,
      ogImage: null,
      translations: {
        fr: { title: "Trek du mont Toubkal", description: "Quatre jours.", itinerary: ["Route.", "", "Sommet."], startPoint: "Imlil", imageAlt: "Trois marcheurs" },
      },
      map: null,
      googleMap: null,
      publishedAt: null,
      updatedAt: new Date("2026-12-01T00:00:00Z"),
      ...changes,
    }),
    locale,
  );

const languagesOf = (metadata: { alternates?: { languages?: unknown } | null }) => metadata.alternates?.languages;

test("a page is offered in the languages in which it is written, and only those", () => {
  const languages = {
    en: "/treks/mount-toubkal-trek",
    fr: "/fr/treks/mount-toubkal-trek",
    "x-default": "/treks/mount-toubkal-trek",
  };
  const english = tripMetadata(trip("en"), "en");
  const french = tripMetadata(trip("fr"), "fr");
  assert.equal(english.alternates?.canonical, "/treks/mount-toubkal-trek");
  assert.equal(french.alternates?.canonical, "/fr/treks/mount-toubkal-trek");
  assert.deepEqual(languagesOf(english), languages);
  assert.deepEqual(languagesOf(french), languages);
});

test("a page that is not translated names the English page as the original, without noindex", () => {
  const spanish = tripMetadata(trip("es"), "es");
  assert.equal(spanish.alternates?.canonical, "/treks/mount-toubkal-trek");
  assert.equal(languagesOf(spanish), undefined);
  assert.equal(spanish.robots, undefined);
  // Without any translation, there is no other language to announce.
  assert.equal(languagesOf(tripMetadata(trip("en", { translations: null }), "en")), undefined);
});

test("a trip says its days, never an empty one, a price or a rating", () => {
  const schema = tripSchema(trip("fr"), "fr");
  assert.deepEqual(schema.itinerary, {
    "@type": "ItemList",
    numberOfItems: 2,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Jour 1", description: "Route." },
      { "@type": "ListItem", position: 3, name: "Jour 3", description: "Sommet." },
    ],
  });
  assert.equal(tripSchema(trip("en"), "en").description, "Four days in the Toubkal massif.");
  assert.doesNotMatch(JSON.stringify(schema), /offer|price|rating|review/i);
});

test("the moments of a one-day trip keep their own names", () => {
  const outing = trip("en", { days: 1, type: "EXCURSION", itinerary: ["Morning departure: by car.\nLunch by the river"] });
  assert.deepEqual(tripSchema(outing, "en").itinerary?.itemListElement, [
    { "@type": "ListItem", position: 1, name: "Morning departure", description: "by car." },
    { "@type": "ListItem", position: 2, name: "Lunch by the river" },
  ]);
});

const settings = (changes: object = {}): SiteSettingsData => ({
  ...(siteSettingsSchema.parse({
    place: "Ouirgane, High Atlas, Morocco",
    email: "",
    phones: ["+212 600 000 000"],
    whatsapp: "",
    whatsapp2: "",
    mealsImage: "",
    mealsImageAlt: "",
    profiles: { google: "", tripadvisor: "", instagram: "", facebook: "", youtube: "" },
    about: { en: "", fr: "", es: "" },
    licence: "",
    legal: { name: "", address: "", cndp: "", hosting: "" },
    ...changes,
  }) as SiteSettingsData),
  updatedAt: null,
});

test("the business has a structured address, and nothing that nobody wrote", () => {
  const [website, business] = homeSchema(settings(), "en")["@graph"] as Record<string, unknown>[];
  assert.equal(website["@type"], "WebSite");
  assert.deepEqual(business.address, { "@type": "PostalAddress", addressLocality: "Ouirgane", addressCountry: "MA" });
  assert.equal(business.telephone, "+212600000000");
  assert.ok(!("email" in business) && !("sameAs" in business));
  // One name per site: Google reads it on "/" only.
  assert.equal(homeSchema(settings(), "fr")["@graph"].length, 1);
});

test("official profiles are announced once the owner has given them", () => {
  const google = "https://maps.app.goo.gl/example";
  const profiles = { google, tripadvisor: "", instagram: "", facebook: "", youtube: "" };
  const [, business] = homeSchema(settings({ profiles }), "en")["@graph"] as Record<string, unknown>[];
  assert.deepEqual(business.sameAs, [google]);
});

const member = localizeMember(
  toMemberSource({ id: "m", name: "Test Guide", role: "Guide", bio: null, photo: null, languages: ["ber", "fr"], certifications: "Diploma", translations: null, updatedAt: new Date(0) }),
  "en",
);

test("the certifications of a guide stay in the text: they are not proven to the search engines", () => {
  const [person] = teamSchema(settings(), [member], "en").employee as Record<string, unknown>[];
  assert.equal(person.jobTitle, "Guide");
  assert.doesNotMatch(JSON.stringify(person), /Diploma/);
});

const place = localizePlace(
  toPlaceSource({
    id: "p", slug: "imlil", name: "Imlil", description: "<p>A village.</p>", position: null, images: [], imageAlts: null, faq: null,
    metaTitle: null, metaDescription: null, translations: null, publishedAt: null, updatedAt: new Date(0),
  }),
  "en",
);

test("a destination has a position only when it was confirmed on the map", () => {
  assert.ok(!("geo" in placeSchema(place, "en")));
  assert.deepEqual(placeSchema({ ...place, position: [-7.9, 31.1] }, "en").geo, { "@type": "GeoCoordinates", latitude: 31.1, longitude: -7.9 });
  assert.equal(placeMetadata(place, "en", { treks: true, excursions: false }).alternates?.canonical, "/destinations/imlil");
});

const guideRow = {
  id: "g", slug: "prepare", title: "How to prepare?", summary: "Walk before.", content: "<p>Walk.</p>", coverImage: null, coverAlt: null, faq: null,
  destinationId: null, writerId: "m", reviewerId: "m", reviewedAt: new Date("2026-12-02T10:00:00Z"), metaTitle: null, metaDescription: null,
  translations: null, publishedAt: new Date("2026-12-01T10:00:00Z"), contentUpdatedAt: new Date("2026-12-03T10:00:00Z"), updatedAt: new Date("2026-12-09T10:00:00Z"),
};

test("a guide is signed by its writer, or by the business", () => {
  const guide = localizeGuide(toGuideSource(guideRow), "fr");
  const signed = guideSchema(guide, "fr", { writer: member, reviewer: member });
  assert.equal((signed.author as { name: string }).name, "Test Guide");
  assert.equal(signed.mainEntityOfPage.lastReviewed, "2026-12-02");
  // Still in English on the French page, and its date is the one of the text, not of the last save.
  assert.equal(signed.inLanguage, "en");
  assert.equal(signed.dateModified, "2026-12-03T10:00:00.000Z");
  assert.equal((guideSchema(guide, "fr").author as { "@type": string })["@type"], "TravelAgency");
  assert.equal(guideMetadata(guide, "fr").alternates?.canonical, "/travel-guides/prepare");
});

test("a guide written long before its publication is not older than it", () => {
  const { guide } = toGuideSource({ ...guideRow, publishedAt: new Date("2026-12-20T10:00:00Z") });
  assert.equal(guide.changedAt, "2026-12-20T10:00:00.000Z");
  assert.equal(toGuideSource({ ...guideRow, contentUpdatedAt: null }).guide.changedAt, "2026-12-01T10:00:00.000Z");
  assert.equal(toGuideSource({ ...guideRow, contentUpdatedAt: null, publishedAt: null }).guide.changedAt, "2026-12-09T10:00:00.000Z");
});
