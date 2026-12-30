"use client";

import { useId, useState, type FormEvent } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { toLinkAddress } from "./link-address";
import { findPages, useSitePages } from "./site-pages";
import { LinkTool } from "./tools";

/** Turns the selected words into a link: to a page of the site, chosen by its name, or to an address. */
export function LinkButton({ editor, lang }: { editor: Editor; lang: ContentLocale }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const { isLink, isEmpty } = useEditorState({
    editor,
    selector: ({ editor: e }) => ({ isLink: e.isActive("link"), isEmpty: e.state.selection.empty }),
  });

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <LinkTool isOn={isLink} />
      </PopoverTrigger>
      <PopoverContent
        className="w-88 max-w-[calc(100vw-2rem)]"
        collisionPadding={16}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          editor.commands.focus();
        }}
      >
        {isEmpty && !isLink ? (
          <p className="text-13">{t("editor.link.selectFirst")}</p>
        ) : (
          <LinkForm editor={editor} lang={lang} isLink={isLink} onDone={() => setIsOpen(false)} />
        )}
      </PopoverContent>
    </Popover>
  );
}

type LinkFormProps = { editor: Editor; lang: ContentLocale; isLink: boolean; onDone: () => void };

function LinkForm({ editor, lang, isLink, onDone }: LinkFormProps) {
  const { t } = useTranslation();
  const id = useId();
  const [typed, setTyped] = useState(() => String(editor.getAttributes("link").href ?? ""));
  const [hasError, setHasError] = useState(false);
  const pages = findPages(useSitePages(lang), typed);
  const link = () => editor.chain().extendMarkRange("link");

  const apply = (address: string | null) => {
    setHasError(address === null);
    if (address === null) return;
    link().setLink({ href: address }).run();
    onDone();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    // A panel is outside the form of the page in the document, but not for React.
    event.stopPropagation();
    const onlyPage = typed.trim() && pages.length === 1 ? pages[0].path : null;
    apply(toLinkAddress(typed) ?? onlyPage);
  };

  return (
    <form noValidate className="grid gap-2" onSubmit={submit}>
      <label htmlFor={id} className="text-xs font-medium">
        {t("editor.link.address")}
      </label>
      <Input
        id={id}
        value={typed}
        onChange={(event) => {
          setTyped(event.target.value);
          setHasError(false);
        }}
        placeholder={t("editor.link.placeholder")}
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? `${id}-error` : undefined}
      />
      {hasError && (
        <p id={`${id}-error`} role="alert" className="text-xs font-medium text-destructive">
          {t("editor.link.invalid")}
        </p>
      )}
      {pages.length > 0 && (
        <ul aria-label={t("editor.link.pages")} className="-mx-1 max-h-56 overflow-y-auto">
          {pages.map(({ path, kind, title }) => (
            <li key={path}>
              <button
                type="button"
                onClick={() => apply(path)}
                className="grid w-full gap-x-2 rounded-sm px-2 py-1.5 text-left text-13 outline-none hover:bg-accent focus-visible:bg-accent touch:min-h-11"
              >
                {title}
                <span className="text-xs text-muted-foreground">{t(`editor.link.kinds.${kind}`)}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex justify-end gap-2 pt-1">
        {isLink && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              link().unsetLink().run();
              onDone();
            }}
          >
            {t("editor.link.remove")}
          </Button>
        )}
        <Button type="submit" size="sm">
          {t("editor.link.apply")}
        </Button>
      </div>
    </form>
  );
}
