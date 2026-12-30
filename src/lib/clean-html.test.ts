import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanHtml } from "./clean-html";

test("what the editor produces is kept, to the letter", () => {
  for (const html of [
    "<h2>Le Toubkal</h2><h3>À pied</h3><p>Un <strong>grand</strong> <em>sommet</em>.<br />Suite</p>",
    "<ul><li><p>Eau</p></li></ul><ol><li><p>Pain</p></li></ol><blockquote><p>Citation</p></blockquote>",
    '<p><a href="/treks">Nos treks</a> <a href="https://example.test/a?b=1&amp;c=2">x</a> <a href="mailto:guide@example.test">y</a></p>',
    "<p>4\u00A0167\u00A0m &amp; \"plus\" &lt; 5\u00A0000 &gt; 1</p>",
    '<table><tbody><tr><th scope="col"><p>Mois</p></th><th scope="col"><p></p></th></tr><tr><td><p>Mai</p></td><td><p>Neige</p></td></tr></tbody></table>',
  ]) {
    assert.equal(cleanHtml(html), html);
  }
});

test("of a link, only the address is kept", () => {
  assert.equal(cleanHtml('<a href="https://example.test" target="_blank" rel="noopener" class="x">x</a>'), '<a href="https://example.test">x</a>');
});

test("a table of a word processor keeps its cells and loses its styles", () => {
  const html =
    '<table class="MsoTableGrid" border="1" style="width:400pt"><colgroup><col width="200"></colgroup><thead><tr><th scope="colgroup" align="left">Mois</th></tr></thead><tbody><tr style="height:20pt"><td width="200" colspan="2" bgcolor="red" style="border:solid">Mai</td></tr></tbody></table>';
  assert.equal(cleanHtml(html), "<table><thead><tr><th>Mois</th></tr></thead><tbody><tr><td>Mai</td></tr></tbody></table>");
});

for (const [name, html] of Object.entries({
  script: "<p>a</p><script>alert(1)</script>",
  "event attribute": '<p onclick="alert(1)">a</p>',
  "broken image": '<img src=x onerror="alert(1)">',
  "javascript link": '<a href="javascript:alert(1)">a</a>',
  "javascript link with a tab": '<a href="java\tscript:alert(1)">a</a>',
  "javascript link with entities": '<a href="&#106;avascript:alert(1)">a</a>',
  "data link": '<a href="data:text/html,<script>alert(1)</script>">a</a>',
  "protocol-relative link": '<a href="//evil.test">a</a>',
  frame: '<iframe src="https://evil.test"></iframe>',
  svg: '<svg onload="alert(1)"><circle/></svg>',
  "mathml confusion": "<math><mi><style><img src=x onerror=alert(1)></style></mi></math>",
  style: '<p style="position:fixed;inset:0">a</p><style>body{display:none}</style>',
  form: '<form action="https://evil.test"><input name="password"></form>',
  "unclosed tag": "<p>a<img src=x onerror=alert(1)//",
  meta: '<meta http-equiv="refresh" content="0;url=https://evil.test">',
})) {
  test(`removed: ${name}`, () => {
    const clean = cleanHtml(html);
    assert.doesNotMatch(clean, /<(script|img|iframe|svg|math|style|form|input|meta)|\son\w+=|javascript:|data:|\sstyle=|evil\.test/i, clean);
  });
}
