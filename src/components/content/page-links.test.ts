import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { SitePage } from "@/components/shared/rich-text/site-pages";
import { brokenLinks, unlinkedPages } from "./page-links";

const SITE = "https://wildhaven.ma";

const PAGES: SitePage[] = [
  { path: "/", kind: "page", title: "Accueil" },
  { path: "/treks/mount-toubkal-trek", kind: "trek", title: "Trek du mont Toubkal" },
  { path: "/travel-guides/imlil-or-ouirgane", kind: "guide", title: "Imlil ou Ouirgane ?" },
];

describe("links of a text to the pages of the site", () => {
  it("accepts the pages online, in any language, and leaves the other sites alone", () => {
    const html = `<p><a href="/treks/mount-toubkal-trek">a</a> <a href="https://www.wildhaven.ma/fr/treks/mount-toubkal-trek?x=1#day-2">b</a>
      <a href="/reviews">c</a> <a href="https://example.com/treks/none">d</a> <a href="mailto:a@example.com">e</a></p>`;
    assert.deepEqual(brokenLinks(html, PAGES, SITE), []);
  });

  it("finds the ones that lead nowhere, wherever they are", () => {
    const html = `<table><tr><td><a href="/treks/lac-ifni"><strong>Lac</strong> Ifni</a></td></tr></table><p><a href="/es/guias">Guías</a></p>`;
    assert.deepEqual(brokenLinks(html, PAGES, SITE), [
      { href: "/treks/lac-ifni", words: "Lac Ifni" },
      { href: "/es/guias", words: "Guías" },
    ]);
  });

  it("finds the contents that are named without a link", () => {
    const named = "<p>Le <em>Trek du mont Toubkal</em> dure 4 jours. Accueil.</p>";
    assert.deepEqual(unlinkedPages(named, PAGES, SITE).map(({ path }) => path), ["/treks/mount-toubkal-trek"]);
    assert.deepEqual(unlinkedPages(`${named}<p><a href="/fr/treks/mount-toubkal-trek">Voir</a></p>`, PAGES, SITE), []);
    assert.deepEqual(unlinkedPages("<p>Un trek du mont Toubkalien.</p>", PAGES, SITE), []);
  });
});
