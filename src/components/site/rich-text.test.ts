import assert from "node:assert/strict";
import { test } from "node:test";
import { headingsOf, readRichText, toSitePath, type RichElement, type RichNode } from "./rich-text";

/** "p(Hello strong(you))": what is drawn, without the details. */
const outline = (nodes: readonly RichNode[]): string =>
  nodes.map((node) => (typeof node === "string" ? node : `${node.tag}(${outline(node.children)})`)).join("");

test("what the editor produces is read as it is", () => {
  const html =
    "<h2>Le Toubkal</h2><p>Un <strong>grand</strong> <em>sommet</em>,<br />4 167 m</p><ul><li><p>Eau</p></li></ul><blockquote><p>Citation</p></blockquote>";
  assert.equal(
    outline(readRichText(html)),
    "h2(Le Toubkal)p(Un strong(grand) em(sommet),br()4 167 m)ul(li(p(Eau)))blockquote(p(Citation))",
  );
});

test("a text of the editor never adds anything else to the page", () => {
  const html =
    '<p onclick="alert(1)">a<img src=x onerror="alert(1)"><iframe src="https://evil.test"></iframe></p><script>alert(1)</script><style>p{color:red}</style><!-- <b>note</b> --><div>b</div>';
  assert.equal(outline(readRichText(html)), "p(a)b");
});

test("only the links that a visitor can follow are kept", () => {
  const target = (html: string) => (readRichText(html)[0] as RichElement).href;
  assert.equal(target('<a href="https://example.test/?a=1&amp;b=2" rel="noopener">x</a>'), "https://example.test/?a=1&b=2");
  assert.equal(target("<a class='x' href='/treks'>x</a>"), "/treks");
  assert.equal(target('<a href="mailto:a@b.test">x</a>'), "mailto:a@b.test");
  for (const href of ["javascript:alert(1)", "&#106;avascript:alert(1)", "java\tscript:alert(1)", "//evil.test", "data:text/html,x"]) {
    assert.equal(target(`<a href="${href}">x</a>`), undefined, href);
  }
});

test("entities are read, and a quoted value may contain a >", () => {
  assert.deepEqual(readRichText('<p title="a > b">Eau &amp; pain &lt; 5&nbsp;kg &#39;ok&#39; &unknown;</p>'), [
    { tag: "p", children: ["Eau & pain < 5\u00A0kg 'ok' &unknown;"] },
  ]);
});

test("a paragraph that was never closed ends where the next block begins", () => {
  assert.equal(outline(readRichText("<p>a<p>b<ul><li>c</ul>d")), "p(a)p(b)ul(li(c))d");
});

test("the lines left empty in the editor leave no hole", () => {
  assert.equal(outline(readRichText("<p></p><h2> </h2><p>a</p><p>&nbsp;</p>")), "p(a)");
});

test("each section has its own address, that the page does not use yet", () => {
  const nodes = readRichText("<h2>À emporter</h2><p>a</p><h3>Eau</h3><h2>À emporter</h2><h2>Content</h2><h2>!</h2>");
  assert.deepEqual(headingsOf(nodes), [
    { id: "a-emporter", text: "À emporter" },
    { id: "a-emporter-2", text: "À emporter" },
    { id: "content-2", text: "Content" },
    { id: "section", text: "!" },
  ]);
});

test("the first rows of titles of a table are its head", () => {
  const cell = (tag: string, text: string) => `<${tag} colspan="1" rowspan="1"><p>${text}</p></${tag}>`;
  const html = `<table style="min-width: 50px"><colgroup><col style="min-width: 25px"></colgroup><tbody>
    <tr>${cell("th", "Mois")}${cell("th", "Neige")}</tr>
    <tr>${cell("th", "Mai")}${cell("td", "Non")}</tr>
  </tbody></table>`;
  const [table] = readRichText(html) as RichElement[];
  assert.equal(outline([table]), "table(thead(tr(th(p(Mois))th(p(Neige))))tbody(tr(th(p(Mai))td(p(Non)))))");
  const scopes = (part: number) => ((table.children[part] as RichElement).children[0] as RichElement).children.map((item) => (item as RichElement).scope);
  assert.deepEqual([scopes(0), scopes(1)], [["col", "col"], ["row", undefined]]);
});

test("a table without titles has no head", () => {
  assert.equal(outline(readRichText("<table><tbody><tr><td>a</td></tr><tr></tr></tbody></table>")), "table(tbody(tr(td(a))))");
});

test("a link to our own pages keeps the language of the visitor", () => {
  const site = "https://wildhaven.ma";
  assert.equal(toSitePath("/treks/mount-toubkal-trek", site, "fr"), "/fr/treks/mount-toubkal-trek");
  assert.equal(toSitePath("https://www.wildhaven.ma/fr/book?trip=x#form", site, "es"), "/es/book?trip=x#form");
  assert.equal(toSitePath("https://wildhaven.ma/es", site, "en"), "/");
  for (const href of ["https://example.test/treks", "mailto:a@b.test", "#eau", "/uploads/guides/plan.pdf"]) {
    assert.equal(toSitePath(href, site, "fr"), null, href);
  }
});
