"use client";

import { findParentNode, useEditorState, type Editor } from "@tiptap/react";
import { ChevronDown, Table2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ToolButton } from "./tool-button";
import { TableTool } from "./tools";

const findTable = findParentNode(({ type }) => type.name === "table");

/** Adds a table; when the cursor is in one, changes its rows and columns. */
export function TableButton({ editor }: { editor: Editor }) {
  const { t } = useTranslation();
  const { rows, columns } = useEditorState({
    editor,
    selector: ({ editor: { state } }) => {
      const table = findTable(state.selection)?.node;
      return { rows: table?.childCount ?? 0, columns: table?.firstChild?.childCount ?? 0 };
    },
  });
  const chain = () => editor.chain().focus();

  if (rows === 0) return <TableTool onClick={() => chain().insertTable({ rows: 3, cols: 3 }).run()} />;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <ToolButton>
          <Table2 aria-hidden="true" />
          {/* On a phone, longer words would add a line of buttons and push the text down under the finger. */}
          <span className="md:hidden">{t("editor.table.add")}</span>
          <span className="max-md:hidden">{t("editor.table.edit")}</span>
          <ChevronDown aria-hidden="true" />
        </ToolButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editor.commands.focus();
        }}
      >
        <DropdownMenuItem onSelect={() => chain().addRowAfter().run()}>{t("editor.table.addRow")}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => chain().addColumnAfter().run()}>{t("editor.table.addColumn")}</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={rows < 2} onSelect={() => chain().deleteRow().run()}>
          {t("editor.table.deleteRow")}
        </DropdownMenuItem>
        <DropdownMenuItem disabled={columns < 2} onSelect={() => chain().deleteColumn().run()}>
          {t("editor.table.deleteColumn")}
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => chain().deleteTable().run()}>
          {t("editor.table.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
