import assert from "node:assert/strict";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { after, describe, it } from "node:test";
import { PrismaClient } from "@prisma/client";
import sharp from "sharp";
import { send, siteAddress, signIn, visit } from "./app";

/**
 * The life of an experience, through the real server and its database: written in the dashboard,
 * published, found on the site and by search engines, booked by a traveller, changed, taken down.
 *
 * With the application running and the settings of .env: npm run test:scenario
 */

const NAME = `Scenario ${Date.now().toString(36)}`;
const SLUG = NAME.toLowerCase().replace(" ", "-");

const TEXTS = {
  title: NAME,
  type: "TOUR",
  days: 2,
  level: 3,
  startPoint: "Imlil, after pick-up in Marrakech",
  endPoint: "Imlil",
  description: "Two days between Imlil and the refuge, written by a test.",
  highlights: "Night at the refuge\nView over the valley",
  itinerary: ["Walk up from Imlil to the refuge.", "Walk back down to Imlil."],
  included: "A mountain guide\nLunch every day",
  notIncluded: "Personal expenses",
};
const FRENCH = {
  title: `${NAME} en français`,
  startPoint: "Imlil, après la prise en charge à Marrakech",
  endPoint: "Imlil",
  description: "Deux jours entre Imlil et le refuge, écrits par un test.",
  highlights: "Nuit au refuge\nVue sur la vallée",
  itinerary: ["Montée d'Imlil au refuge.", "Descente vers Imlil."],
  included: "Un guide de montagne\nLe déjeuner chaque jour",
  notIncluded: "Dépenses personnelles",
};

const stop = (id: string, role: string, day: number, name: string, position: [number, number]) => ({
  ...{ id, role, day, name, position, verified: true },
  ...(role !== "start" && { leg: { mode: "walk", verified: false } }),
});
const STOPS = [
  stop("imlil", "start", 1, "Imlil", [-7.9188, 31.1368]),
  stop("shrine", "stop", 1, "Sidi Chamharouch", [-7.9165, 31.0998]),
  stop("refuge", "end", 2, "Toubkal refuge", [-7.9386, 31.0631]),
];

/** A photo as a camera writes it, with where it was taken. */
const photo = async (name: string, background: string) => {
  const image = sharp({ create: { width: 1600, height: 1000, channels: 3, background } });
  const bytes = await image.withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "31/1 8/1 12/1" } }).jpeg().toBuffer();
  return new File([new Uint8Array(bytes)], name, { type: "image/jpeg" });
};

const structuredData = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([^<]*)<\/script>/g)].flatMap(([, json]): Record<string, unknown>[] => JSON.parse(json));
const canonical = (html: string) => /<link rel="canonical" href="([^"]+)"/.exec(html)?.[1];
const languages = (html: string) => [...html.matchAll(/<link rel="alternate" hrefLang="([^"]+)"/gi)].map(([, language]) => language).sort();

describe("an experience, from the dashboard to the traveller", () => {
  const db = new PrismaClient();
  let team: Awaited<ReturnType<typeof signIn>>;
  let id = "";
  let photos: string[] = [];

  after(async () => {
    if (id) {
      await db.booking.deleteMany({ where: { experienceId: id } });
      await db.formerSlug.deleteMany({ where: { targetId: id } });
      await db.experience.delete({ where: { id } });
      await Promise.all(photos.map((address) => unlink(path.join("storage", address)).catch(() => {})));
    }
    await db.$disconnect();
  });

  it("a draft needs only a name, and nobody sees it", async () => {
    team = await signIn();
    const form = new FormData();
    form.set("title", NAME);
    const { status, data, error } = await team("POST", "/experiences", form);
    assert.equal(status, 201, JSON.stringify(error));
    const draft = data as { id: string; slug: string; published: boolean };
    id = draft.id;
    assert.deepEqual([draft.slug, draft.published], [SLUG, false]);
    assert.equal((await visit(`/treks/${SLUG}`)).status, 404);
  });

  it("an unfinished experience is not published, and the answer says what is missing", async () => {
    const { status, error } = await team("PATCH", `/experiences/${id}`, { published: true });
    assert.equal(status, 422);
    assert.deepEqual(Object.keys(error?.details as object), ["description"]);
  });

  it("the photos are kept, in the order chosen, without the place where they were taken", async () => {
    const form = new FormData();
    form.append("images", await photo("second.jpg", "#7a5230"));
    form.append("images", await photo("first.jpg", "#2d5016"));
    form.set("imageOrder", JSON.stringify(["file:1", "file:0"]));
    form.set("imageAlts", JSON.stringify({ "file:1": { en: "The refuge at dawn", fr: "Le refuge à l'aube" } }));
    const { status, data, error } = await team("PATCH", `/experiences/${id}`, form);
    assert.equal(status, 200, JSON.stringify(error));
    photos = (data as { images: string[] }).images;
    assert.equal(photos.length, 2);
    const stored = await visit(photos[0]);
    const { exif, width } = await sharp(stored.body).metadata();
    const { dominant } = await sharp(stored.body).stats();
    assert.deepEqual([stored.status, exif, width, dominant.g > dominant.r], [200, undefined, 1600, true]);
  });

  it("a straight line between two places is never accepted as a path", async () => {
    const line = [STOPS[0].position, STOPS[1].position];
    const stops = STOPS.map((item) => (item.id === "shrine" ? { ...item, leg: { mode: "walk", verified: true, route: line } } : item));
    const { status } = await team("PATCH", `/experiences/${id}`, { days: 2, map: { status: "VERIFIED", visible: true, stops } });
    assert.equal(status, 422);
  });

  it("with its texts, its steps and its French translation, it is published", async () => {
    const map = { status: "VERIFIED", visible: true, stops: STOPS };
    const { status, data, error } = await team("PATCH", `/experiences/${id}`, { ...TEXTS, map, translations: { fr: FRENCH }, published: true });
    assert.equal(status, 200, JSON.stringify(error));
    assert.equal((data as { published: boolean }).published, true);
  });

  it("travellers read it in English and in French", async () => {
    const english = await visit(`/treks/${SLUG}`);
    assert.equal(english.status, 200);
    for (const text of [TEXTS.description, "Night at the refuge", "Walk up from Imlil to the refuge.", "Sidi Chamharouch", "The refuge at dawn"]) {
      assert.ok(english.text.includes(text), `"${text}" is not on the page`);
    }
    const french = await visit(`/fr/treks/${SLUG}`);
    assert.match(french.text, /<html lang="fr"/);
    for (const text of ["Deux jours entre Imlil et le refuge", "Nuit au refuge", "Un guide de montagne"]) {
      assert.ok(french.text.includes(text), `"${text}" is not on the French page`);
    }
    assert.ok((await visit("/treks")).text.includes(NAME), "it is not in the list of the treks");
  });

  it("the last published is the first trek of the home page, in every language", async () => {
    for (const language of ["", "/fr", "/es"]) {
      const { text } = await visit(language || "/");
      const [, first] = new RegExp(`href="${language}/treks/([^"/]+)"`).exec(text) ?? [];
      assert.equal(first, SLUG, `${language || "/"} begins with another trek`);
    }
  });

  it("the map goes from the start to the finish, and says that a link is not a path", async () => {
    const { text } = await visit(`/treks/${SLUG}`);
    const [sketch = ""] = /<svg class="map-sketch"[\s\S]*?<\/svg>/.exec(text) ?? [];
    const count = (part: string) => sketch.split(part).length - 1;
    // Three places, so two links, each with its direction.
    assert.deepEqual([count('data-start="true"'), count('data-end="true"'), count("route-link")], [1, 1, 2]);
    assert.ok(count("sketch-arrow") >= 2, "the direction is missing");
    for (const label of ["Start", "Finish", "Link between two stops, not a path"]) assert.ok(text.includes(label), `"${label}" is not in the legend`);
  });

  it("its photos are served in a light format", async () => {
    const { text } = await visit(`/treks/${SLUG}`);
    const [, address = ""] = /imageSrcSet="(\S+)/i.exec(text) ?? [];
    const light = await visit(address.replaceAll("&amp;", "&"), { accept: "image/avif,image/webp,*/*" });
    assert.deepEqual([light.status, light.headers["content-type"]], [200, "image/avif"]);
  });

  it("search engines get one address per language that is really written", async () => {
    const [english, french, spanish] = await Promise.all(["", "/fr", "/es"].map((prefix) => visit(`${prefix}/treks/${SLUG}`)));
    assert.equal(canonical(english.text), siteAddress(`/treks/${SLUG}`));
    assert.equal(canonical(french.text), siteAddress(`/fr/treks/${SLUG}`));
    assert.deepEqual(languages(french.text), ["en", "fr", "x-default"]);
    // Not translated: the page helps the visitor, the English one is the reference.
    assert.equal(canonical(spanish.text), siteAddress(`/treks/${SLUG}`));
    assert.deepEqual(languages(spanish.text), []);

    const { text: sitemap } = await visit("/sitemap.xml");
    const listed = (address: string) => sitemap.includes(`<loc>${siteAddress(address)}</loc>`);
    assert.deepEqual(["", "/fr", "/es"].map((prefix) => listed(`${prefix}/treks/${SLUG}`)), [true, true, false]);
    assert.ok(sitemap.includes(photos[0]), "its photos are not in the sitemap");
  });

  it("the structured data say what the page shows, without a price or a rating", async () => {
    const { text } = await visit(`/fr/treks/${SLUG}`);
    const trip = structuredData(text).find((item) => item["@type"] === "TouristTrip");
    assert.equal(trip?.name, FRENCH.title);
    assert.doesNotMatch(JSON.stringify(structuredData(text)), /"(offers|price|aggregateRating|review)"/i);
  });

  it("a traveller asks for it, and the team finds the request", async () => {
    const day = new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10);
    const request = { experienceId: id, date: day, adults: 2, children: 1, fullName: "Test Traveller", email: "traveller@example.com", phone: "+33 6 12 34 56 78", locale: "fr" };
    assert.equal((await send("/api/bookings", request, "https://example.com")).status, 403);
    const sent = await send("/api/bookings", request);
    assert.equal(sent.status, 201, sent.text);
    const { reference } = (JSON.parse(sent.text) as { data: { reference: string } }).data;

    const { data } = await team("GET", `/bookings?experienceId=${id}`);
    const [booking] = data as { reference: string; status: string; adults: number; locale: string; date: string }[];
    assert.deepEqual([booking.reference, booking.status, booking.adults, booking.locale], [reference, "PENDING", 2, "fr"]);
    assert.equal(booking.date.slice(0, 10), day);
  });

  it("a change is on the site at once", async () => {
    const description = "The description, changed a moment ago.";
    assert.equal((await team("PATCH", `/experiences/${id}`, { description })).status, 200);
    const { text } = await visit(`/treks/${SLUG}`);
    assert.ok(text.includes(description) && !text.includes(TEXTS.description), "the page still shows the former text");
    assert.ok(text.includes("Night at the refuge"), "what was not changed is gone");
  });

  it("with a new address, the former one still leads to it", async () => {
    const slug = `${SLUG}-renamed`;
    assert.equal((await team("PATCH", `/experiences/${id}`, { title: `${NAME} renamed` })).status, 200);
    assert.equal((await visit(`/treks/${SLUG}`)).status, 200, "a new name must not change a published address");
    assert.equal((await team("PATCH", `/experiences/${id}`, { slug })).status, 200);
    const former = await visit(`/fr/treks/${SLUG}`);
    assert.deepEqual([former.status, new URL(former.headers.location ?? "", siteAddress("/")).pathname], [308, `/fr/treks/${slug}`]);
    assert.equal((await visit(`/fr/treks/${slug}`)).status, 200);
  });

  it("taken down, it leaves the site but not the dashboard, and its requests stay", async () => {
    assert.equal((await team("PATCH", `/experiences/${id}`, { published: false })).status, 200);
    assert.equal((await visit(`/treks/${SLUG}-renamed`)).status, 404);
    assert.ok(!(await visit("/sitemap.xml")).text.includes(SLUG), "it is still in the sitemap");
    assert.equal((await team("DELETE", `/experiences/${id}`)).status, 409, "an experience with requests must not be deleted");
    assert.equal((await team("GET", `/experiences/${id}`)).status, 200);
  });
});
