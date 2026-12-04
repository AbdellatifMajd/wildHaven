"use client";

import { useId, useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Pilcrow,
  Quote,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/utils/cn";

type RichTextEditorProps = {
  id: string;
  /** HTML stored in Blog.content. */
  value: string;
  onChange: (html: string) => void;
  invalid?: boolean;
  describedBy?: string;
};

const webUrl = z.url({ protocol: /^https?$/ });

/**
 * Tiptap editor producing HTML (Blog.content is a LongText string). Only the
 * formatting asked for is enabled; no image upload inside the content (the
 * backend has no endpoint for it).
 */
export function RichTextEditor({ id, value, onChange, invalid, describedBy }: RichTextEditorProps) {
  const { t } = useTranslation();

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: "https",
          protocols: ["http", "https"],
        },
      }),
      Placeholder.configure({ placeholder: t("editor.placeholder") }),
    ],
    content: value,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": `${id}-label`,
        ...(describedBy ? { "aria-describedby": describedBy } : {}),
        ...(invalid ? { "aria-invalid": "true" } : {}),
        class: "rich-text min-h-72 px-3.5 py-3 outline-none",
      },
    },
    onUpdate: ({ editor: current }) => onChange(current.isEmpty ? "" : current.getHTML()),
  });

  return (
    <div
      className={cn(
        "overflow-hidden rounded-md border border-input bg-background transition-[border-color,box-shadow] duration-150 hover:border-border-strong focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/15",
        invalid && "border-destructive",
      )}
    >
      {editor ? (
        <>
          <Toolbar editor={editor} />
          <EditorContent editor={editor} />
        </>
      ) : (
        <div className="space-y-3 p-4" aria-hidden="true">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      )}
    </div>
  );
}

function Toolbar({ editor }: { editor: Editor }) {
  const { t } = useTranslation();
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      paragraph: e.isActive("paragraph"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      blockquote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const chain = () => editor.chain().focus();

  return (
    <div
      role="toolbar"
      aria-label={t("editor.toolbar")}
      className="flex flex-wrap items-center gap-0.5 border-b bg-muted p-1"
    >
      <ToolButton label={t("editor.paragraph")} active={state.paragraph} onClick={() => chain().setParagraph().run()}>
        <Pilcrow />
      </ToolButton>
      <ToolButton label={t("editor.heading2")} active={state.h2} onClick={() => chain().toggleHeading({ level: 2 }).run()}>
        <Heading2 />
      </ToolButton>
      <ToolButton label={t("editor.heading3")} active={state.h3} onClick={() => chain().toggleHeading({ level: 3 }).run()}>
        <Heading3 />
      </ToolButton>
      <ToolbarDivider />
      <ToolButton label={t("editor.bold")} active={state.bold} onClick={() => chain().toggleBold().run()}>
        <Bold />
      </ToolButton>
      <ToolButton label={t("editor.italic")} active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <Italic />
      </ToolButton>
      <ToolButton label={t("editor.underline")} active={state.underline} onClick={() => chain().toggleUnderline().run()}>
        <Underline />
      </ToolButton>
      <ToolbarDivider />
      <ToolButton label={t("editor.bulletList")} active={state.bulletList} onClick={() => chain().toggleBulletList().run()}>
        <List />
      </ToolButton>
      <ToolButton label={t("editor.orderedList")} active={state.orderedList} onClick={() => chain().toggleOrderedList().run()}>
        <ListOrdered />
      </ToolButton>
      <ToolButton label={t("editor.quote")} active={state.blockquote} onClick={() => chain().toggleBlockquote().run()}>
        <Quote />
      </ToolButton>
      <LinkButton editor={editor} active={state.link} />
      <ToolbarDivider />
      <ToolButton label={t("editor.undo")} disabled={!state.canUndo} onClick={() => chain().undo().run()}>
        <Undo2 />
      </ToolButton>
      <ToolButton label={t("editor.redo")} disabled={!state.canRedo} onClick={() => chain().redo().run()}>
        <Redo2 />
      </ToolButton>
    </div>
  );
}

function ToolbarDivider() {
  return <Separator orientation="vertical" className="mx-1 h-4 bg-border-strong data-[orientation=vertical]:h-4" />;
}

type ToolButtonProps = {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

function ToolButton({ label, active, disabled, onClick, children }: ToolButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      title={label}
      aria-pressed={active === undefined ? undefined : active}
      disabled={disabled}
      onClick={onClick}
      className={cn("size-7", active && "bg-selected text-foreground hover:bg-selected")}
    >
      {children}
    </Button>
  );
}

function LinkButton({ editor, active }: { editor: Editor; active: boolean }) {
  const { t } = useTranslation();
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (next) {
      setUrl(String(editor.getAttributes("link").href ?? ""));
      setError(null);
    }
    setOpen(next);
  };

  const apply = () => {
    const href = url.trim();
    if (!webUrl.safeParse(href).success) {
      setError(t("editor.invalidUrl"));
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    setOpen(false);
  };

  const remove = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t("editor.link")}
          title={t("editor.link")}
          aria-pressed={active}
          className={cn("size-7", active && "bg-selected text-foreground hover:bg-selected")}
        >
          <Link2 />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80">
        <form
          noValidate
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            // The popover is portaled, but React events still bubble to the article form.
            event.stopPropagation();
            apply();
          }}
        >
          <label htmlFor={inputId} className="text-xs font-medium">
            {t("editor.linkUrl")}
          </label>
          <Input
            id={inputId}
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder={t("editor.linkPlaceholder")}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${inputId}-error` : undefined}
            autoFocus
          />
          {error && (
            <p id={`${inputId}-error`} className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}
          <div className="flex justify-end gap-2 pt-1">
            {active && (
              <Button type="button" variant="ghost" size="sm" onClick={remove}>
                {t("editor.removeLink")}
              </Button>
            )}
            <Button type="submit" size="sm">
              {t("editor.applyLink")}
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}
