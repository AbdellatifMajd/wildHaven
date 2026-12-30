"use client";

import { lazy, Suspense, useRef, type ComponentType } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/utils/cn";
import { withLastLine } from "./rich-text/last-line";
import { RichTextView } from "./rich-text/rich-text-view";
import { LinkTool, TableTool, Tools } from "./rich-text/tools";
import { useHandedFocus } from "./rich-text/use-handed-focus";
import type { WritingAreaProps } from "./rich-text/writing-area";

/** Heavier than all the rest of a form: downloaded apart, as soon as a form shows such a text. */
const WritingArea = lazy<ComponentType<WritingAreaProps>>(() => import("./rich-text/writing-area").catch(() => ({ default: NotDownloaded })));

type RichTextEditorProps = Omit<WritingAreaProps, "lang" | "placeholder" | "waiting" | "focusRef"> &
  Partial<Pick<WritingAreaProps, "lang" | "placeholder">>;

/** Text with titles, lists, links, quotes and tables, as HTML. What it produces is what `src/lib/clean-html.ts` keeps. */
export function RichTextEditor({ lang = "en", placeholder, ...props }: RichTextEditorProps) {
  const { t } = useTranslation();
  const focusRef = useRef(false);
  const area = { ...props, lang, placeholder: placeholder ?? t("editor.placeholder") };
  const waiting = <WaitingText {...area} focusRef={focusRef} />;

  return (
    <div
      className={cn(
        "overflow-clip rounded-md border border-input bg-background transition-[border-color,box-shadow] duration-150 hover:border-border-strong focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/15",
        props.invalid && "border-destructive",
      )}
    >
      <Suspense fallback={waiting}>
        <WritingArea {...area} waiting={waiting} focusRef={focusRef} />
      </Suspense>
    </div>
  );
}

/**
 * The text until the editor is there: same buttons, same lines at the same place, so that nothing
 * moves when it comes. Its label, its error and `goTo` find it already.
 */
function WaitingText({ id, value, lang, placeholder, invalid, describedBy, focusRef }: Omit<WritingAreaProps, "onChange" | "waiting">) {
  useHandedFocus(id, focusRef);
  return (
    <>
      <Tools>
        <LinkTool disabled />
        <TableTool disabled />
      </Tools>
      <RichTextView
        id={id}
        value={withLastLine(value)}
        placeholder={placeholder}
        role="textbox"
        tabIndex={0}
        lang={lang}
        aria-multiline
        aria-readonly
        aria-labelledby={`${id}-label`}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        className="min-h-72 px-3.5 py-3 outline-none"
      />
    </>
  );
}

/** No connection, or a new version of the site since the form was opened. The rest of the form still works. */
function NotDownloaded({ waiting }: WritingAreaProps) {
  const { t } = useTranslation();
  return (
    <>
      <p role="alert" className="border-b px-3.5 py-2.5 text-13 font-medium text-destructive">
        {t("editor.notDownloaded")}
      </p>
      {waiting}
    </>
  );
}
