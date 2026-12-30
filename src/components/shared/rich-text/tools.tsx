"use client";

import type { ComponentProps, ReactNode } from "react";
import { Bold, Italic, Link2, List, ListOrdered, Quote, Redo2, Table2, Undo2 } from "lucide-react";
import { Toolbar } from "radix-ui";
import { useTranslation } from "react-i18next";
import { ToolButton } from "./tool-button";

const ICONS = { bold: Bold, italic: Italic, bulletList: List, orderedList: ListOrdered, quote: Quote, undo: Undo2, redo: Redo2 };

/** A button of the editor that opens nothing. */
export type Tool = "title" | "subtitle" | keyof typeof ICONS;

type ButtonProps = Omit<ComponentProps<typeof ToolButton>, "label" | "children">;

type ToolsProps = {
  /** What each button does and shows; nothing as long as the editor is not there: they are disabled. */
  tools?: Record<Tool, ButtonProps>;
  /** `LinkTool` and `TableTool`. */
  children: ReactNode;
};

/** The buttons of the editor, drawn without it: one stop of the Tab key, then the arrows. */
export function Tools({ tools, children }: ToolsProps) {
  const { t } = useTranslation();
  const propsOf = (tool: Tool) => tools?.[tool] ?? { disabled: true };
  const word = (tool: "title" | "subtitle") => <ToolButton {...propsOf(tool)}>{t(`editor.${tool}`)}</ToolButton>;
  const icon = (tool: keyof typeof ICONS) => {
    const Icon = ICONS[tool];
    return (
      <ToolButton label={t(`editor.${tool}`)} {...propsOf(tool)}>
        <Icon />
      </ToolButton>
    );
  };

  return (
    <Toolbar.Root
      aria-label={t("editor.toolbar")}
      // The text keeps the focus, its selection and, on a phone, its keyboard.
      onMouseDown={(event) => event.preventDefault()}
      className="z-[1] flex flex-wrap items-center gap-0.5 border-b bg-muted p-1 md:sticky md:top-[var(--sticky-top,0px)]"
    >
      {word("title")}
      {word("subtitle")}
      <Divider />
      {icon("bold")}
      {icon("italic")}
      <Divider />
      {icon("bulletList")}
      {icon("orderedList")}
      {icon("quote")}
      <Divider />
      {children}
      <span className="ml-auto flex gap-0.5">
        {icon("undo")}
        {icon("redo")}
      </span>
    </Toolbar.Root>
  );
}

const Divider = () => <Toolbar.Separator className="mx-1 h-4 w-px bg-border-strong max-md:hidden" />;

/** Opens the panel of the link. */
export function LinkTool(props: ButtonProps) {
  const { t } = useTranslation();
  return (
    <ToolButton {...props}>
      <Link2 aria-hidden="true" />
      {t("editor.link.label")}
    </ToolButton>
  );
}

/** Adds a table. */
export function TableTool(props: ButtonProps) {
  const { t } = useTranslation();
  return (
    <ToolButton {...props}>
      <Table2 aria-hidden="true" />
      {t("editor.table.add")}
    </ToolButton>
  );
}
