"use client";

import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { writingExtensions } from "./extensions";
import { withLastLine } from "./last-line";
import { Toolbar } from "./toolbar";
import { useHandedFocus } from "./use-handed-focus";

export type WritingAreaProps = {
  id: string;
  /** HTML as `cleanHtml` stores it. */
  value: string;
  onChange: (html: string) => void;
  /** Language of the text (spell checker, screen readers, names of the pages to link to). */
  lang: ContentLocale;
  placeholder: string;
  invalid?: boolean;
  describedBy?: string;
  /** The text as long as there is no editor. */
  waiting: ReactNode;
  /** Whether that text had the focus. */
  focusRef: RefObject<boolean>;
};

/** The text exactly as `cleanHtml` stores it, without the blank lines at its end: what did not change stays equal. */
function toHtml(editor: Editor) {
  if (editor.isEmpty) return "";
  return editor.getHTML().replaceAll("&nbsp;", "\u00A0").replaceAll("<br>", "<br />").replace(/(?:<p>\s*<\/p>)+$/, "");
}

/** The editor itself, with its library: `rich-text-editor.tsx` downloads this file apart. */
export default function WritingArea({ id, value, onChange, lang, placeholder, invalid, describedBy, waiting, focusRef }: WritingAreaProps) {
  const { t } = useTranslation();
  const [extensions] = useState(() => writingExtensions(placeholder));
  /** The last text that the form gave or received, and the same as the editor writes it. */
  const held = useRef({ value, html: "" });

  const editor = useEditor({
    // Made after the first drawing: the library destroys an editor that is not in the page at once.
    immediatelyRender: false,
    extensions,
    content: withLastLine(value),
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        lang,
        spellcheck: "true",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-label`,
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        ...(invalid ? { "aria-invalid": "true" } : {}),
        class: "rich-text min-h-72 px-3.5 py-3 outline-none",
        // Read by the title cells that are still empty (globals.css).
        style: `--column-title: ${JSON.stringify(t("editor.table.columnTitle"))}`,
      },
    },
    // Before anything else can happen to it: the focus alone is already an event of the editor.
    onMount: ({ editor: created }) => {
      held.current = { value, html: toHtml(created) };
    },
    onUpdate: ({ editor: current }) => {
      const html = toHtml(current);
      // The editor can add its last line by itself: nothing was written.
      if (html === held.current.html) return;
      held.current = { value: html, html };
      onChange(html);
    },
  });

  // Written elsewhere: a suggestion, a copy that was restored, another version.
  useEffect(() => {
    if (!editor || value === held.current.value) return;
    editor.commands.setContent(withLastLine(value), { emitUpdate: false });
    held.current = { value, html: toHtml(editor) };
  }, [editor, value]);

  return editor ? <Editing editor={editor} id={id} lang={lang} focusRef={focusRef} /> : waiting;
}

type EditingProps = Pick<WritingAreaProps, "id" | "lang" | "focusRef"> & { editor: Editor };

function Editing({ editor, id, lang, focusRef }: EditingProps) {
  useHandedFocus(id, focusRef);
  return (
    <>
      <Toolbar editor={editor} lang={lang} />
      <EditorContent editor={editor} />
    </>
  );
}
