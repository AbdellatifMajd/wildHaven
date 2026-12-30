"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { LinkButton } from "./link-button";
import { TableButton } from "./table-button";
import { Tools } from "./tools";

/** The buttons of the editor, at work on its text. */
export function Toolbar({ editor, lang }: { editor: Editor; lang: ContentLocale }) {
  const isOn = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      title: e.isActive("heading", { level: 2 }),
      subtitle: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
    }),
  });
  const { canUndo, canRedo } = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ canUndo: e.can().undo(), canRedo: e.can().redo() }),
  });
  const chain = () => editor.chain().focus();

  return (
    <Tools
      tools={{
        title: { isOn: isOn.title, onClick: () => chain().toggleHeading({ level: 2 }).run() },
        subtitle: { isOn: isOn.subtitle, onClick: () => chain().toggleHeading({ level: 3 }).run() },
        bold: { isOn: isOn.bold, onClick: () => chain().toggleBold().run() },
        italic: { isOn: isOn.italic, onClick: () => chain().toggleItalic().run() },
        bulletList: { isOn: isOn.bulletList, onClick: () => chain().toggleBulletList().run() },
        orderedList: { isOn: isOn.orderedList, onClick: () => chain().toggleOrderedList().run() },
        quote: { isOn: isOn.quote, onClick: () => chain().toggleBlockquote().run() },
        undo: { disabled: !canUndo, onClick: () => chain().undo().run() },
        redo: { disabled: !canRedo, onClick: () => chain().redo().run() },
      }}
    >
      <LinkButton editor={editor} lang={lang} />
      <TableButton editor={editor} />
    </Tools>
  );
}
