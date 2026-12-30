/**
 * What is pasted from Word, Google Docs, Excel or a page of the web, brought to what the editor
 * knows: two levels of titles, real lists, tables without merged cells. The editor itself drops
 * the rest (styles, colours, widths).
 */
export function cleanPastedHtml(html: string) {
  const { body } = new DOMParser().parseFromString(html, "text/html");
  renameTitles(body);
  makeWordLists(body);
  splitMergedCells(body);
  dropBlankLines(body);
  for (const link of body.querySelectorAll("a")) {
    for (const name of link.getAttributeNames()) if (name !== "href") link.removeAttribute(name);
  }
  return body.innerHTML;
}

/** The title of the page is a field of its own: in a text, the first level is `h2`. */
const TITLES = { h1: "h2", h4: "h3", h5: "h3", h6: "h3" };

function renameTitles(body: HTMLElement) {
  for (const [from, to] of Object.entries(TITLES)) {
    for (const title of body.querySelectorAll(from)) {
      const renamed = document.createElement(to);
      renamed.append(...title.childNodes);
      title.replaceWith(renamed);
    }
  }
}

/** Word writes a list as paragraphs, each beginning with its own bullet or number. */
function makeWordLists(body: HTMLElement) {
  for (const paragraph of body.querySelectorAll("p[style*='mso-list']")) {
    const marker = paragraph.querySelector("[style*='mso-list:Ignore' i]");
    if (!marker) continue;
    const tag = /[\da-z]/i.test(marker.textContent.trim().replace(/^o$/, "")) ? "ol" : "ul";
    marker.remove();

    const previous = paragraph.previousElementSibling;
    const list = previous?.matches(`${tag}[data-word]`) ? previous : document.createElement(tag);
    if (list !== previous) {
      list.setAttribute("data-word", "");
      paragraph.before(list);
    }
    const item = document.createElement("li");
    item.append(...paragraph.childNodes);
    list.append(item);
    paragraph.remove();
  }
}

/** The node next to a line break, past the blanks between two tags. */
function neighbour(node: Node, side: "previousSibling" | "nextSibling") {
  let next = node[side];
  while (next?.nodeType === Node.TEXT_NODE && !next.textContent?.trim()) next = next[side];
  return next;
}

const isBlock = (node: Node | null) => node instanceof Element && node.matches("p, h2, h3, ul, ol, table, div, blockquote");

/** Blank lines: empty paragraphs, or a line break alone between two blocks (Google Docs). The site has its own spaces. */
function dropBlankLines(body: HTMLElement) {
  for (const block of body.querySelectorAll("p, h2, h3, div")) {
    if (!block.textContent.trim() && !block.querySelector("table")) block.remove();
  }
  for (const lineBreak of body.querySelectorAll("br")) {
    if (isBlock(neighbour(lineBreak, "previousSibling")) || isBlock(neighbour(lineBreak, "nextSibling"))) lineBreak.remove();
  }
}

type SpanningCell = { colSpan: number; rowSpan: number };

/** The cells of a table where each one is seen: a merged cell is followed by blanks (null) on its right and below it. */
export function toGrid<C extends SpanningCell>(rows: readonly (readonly C[])[]): (C | null)[][] {
  const grid: (C | null)[][] = rows.map(() => []);
  rows.forEach((cells, top) => {
    let left = 0;
    for (const cell of cells) {
      while (grid[top][left] !== undefined) left++;
      // 0 means "down to the last row".
      const bottom = cell.rowSpan === 0 ? rows.length : Math.min(top + cell.rowSpan, rows.length);
      for (let row = top; row < bottom; row++) {
        for (let column = left; column < left + cell.colSpan; column++) grid[row][column] = null;
      }
      grid[top][left] = cell;
      left += cell.colSpan;
    }
  });
  return grid.map((cells) => Array.from(cells, (cell) => cell ?? null));
}

/** Each cell in its place; one without a text is really empty. */
function splitMergedCells(body: HTMLElement) {
  for (const table of body.querySelectorAll("table")) {
    const rows = [...table.rows];
    toGrid(rows.map((row) => [...row.cells])).forEach((cells, index) => {
      rows[index].replaceChildren(...cells.map((cell) => (cell?.textContent.trim() ? cell : document.createElement("td"))));
    });
  }
}
