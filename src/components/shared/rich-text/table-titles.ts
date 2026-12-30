import type { EditorState } from "@tiptap/pm/state";

/**
 * The titles of the tables: the whole first row, whatever was deleted, added or pasted, and the
 * cells of the first column that are titles already ("Où", "Pour qui"… of a comparison). Gives
 * the change that puts them right, or null.
 */
export function fixTableTitles({ doc, tr, schema: { nodes } }: EditorState) {
  doc.descendants((table, position) => {
    if (table.type !== nodes.table) return true;
    table.forEach((row, rowOffset, rowIndex) =>
      row.forEach((cell, cellOffset, column) => {
        const isRowTitle = column === 0 && cell.type === nodes.tableHeader;
        const scope = rowIndex === 0 ? "col" : isRowTitle ? "row" : null;
        const type = scope ? nodes.tableHeader : nodes.tableCell;
        if (cell.type === type && (!scope || cell.attrs.scope === scope)) return;
        tr.setNodeMarkup(position + rowOffset + cellOffset + 2, type, scope && { scope });
      }),
    );
    return false;
  });
  return tr.docChanged ? tr : null;
}
