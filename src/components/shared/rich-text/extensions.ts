import { Extension, findParentNode } from "@tiptap/react";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { Placeholder } from "@tiptap/extensions";
import { Plugin } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { cleanPastedHtml } from "./pasted-html";
import { fixTableTitles } from "./table-titles";

/** A cell holds a text and nothing else: never merged, without a width nor an alignment of its own. */
const cellAttributes = {
  colspan: { default: 1, parseHTML: () => 1, rendered: false },
  rowspan: { default: 1, parseHTML: () => 1, rendered: false },
  colwidth: { default: null, parseHTML: () => null, rendered: false },
};
const TextCell = TableCell.extend({ addAttributes: () => cellAttributes, renderHTML: () => ["td", 0] });

/** The title of a column, or of a row that has cells of text. */
const TitleCell = TableHeader.extend({
  addAttributes: () => ({
    ...cellAttributes,
    scope: { default: "col", parseHTML: (cell: HTMLElement) => (cell.parentElement?.querySelector("td") ? "row" : "col") },
  }),
  renderHTML: ({ node }) => ["th", { scope: node.attrs.scope }, 0],
});

const TitledTable = Table.extend({
  renderHTML: () => ["table", ["tbody", 0]],

  /** On the screen only: a wide table scrolls in its own frame. */
  addNodeView: () => () => {
    const dom = document.createElement("div");
    const contentDOM = document.createElement("tbody");
    dom.className = "table-frame";
    dom.appendChild(document.createElement("table")).append(contentDOM);
    return { dom, contentDOM };
  },

  addKeyboardShortcuts() {
    return {
      ...this.parent?.(),
      Tab: () => {
        const { editor } = this;
        if (editor.commands.goToNextCell()) return true;
        // From the last cell, Tab adds a row; from a last row still blank, it leaves the editor.
        const row = findParentNode(({ type }) => type.name === "tableRow")(editor.state.selection);
        if (!row?.node.textContent.trim()) return false;
        return editor.chain().addRowAfter().goToNextCell().run();
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      ...(this.parent?.() ?? []),
      new Plugin({
        appendTransaction: (transactions, _before, state) =>
          transactions.some(({ docChanged }) => docChanged) ? fixTableTitles(state) : null,
      }),
    ];
  },
});

/** What a text of the site is made of: `src/lib/clean-html.ts` keeps exactly this. */
export const writingExtensions = (placeholder: string) => [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    code: false,
    codeBlock: false,
    horizontalRule: false,
    strike: false,
    underline: false,
    link: {
      openOnClick: false,
      // Only a whole address becomes a link by itself: neither "Booking.com" nor "refuge.Au matin".
      shouldAutoLink: (address) => /^https?:\/\//i.test(address),
      defaultProtocol: "https",
      HTMLAttributes: { target: null, rel: null, class: null },
    },
  }),
  TitledTable,
  TableRow,
  TitleCell,
  TextCell,
  Placeholder.configure({ placeholder }),
  Extension.create({ name: "pastedText", transformPastedHTML: cleanPastedHtml }),
];
