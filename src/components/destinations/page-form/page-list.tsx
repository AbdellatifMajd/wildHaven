"use client";

import { useCallback, useDeferredValue, useLayoutEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { listInWords } from "@/components/experiences/form/list-in-words";
import { ConfirmDeleteDialog, ConfirmDialog } from "@/components/shared/confirm-dialog";
import { ContentRow } from "@/components/shared/content-row";
import { FilterSelect } from "@/components/shared/filter-select";
import { ListToolbar } from "@/components/shared/list-toolbar";
import { RowActions, type RowAction } from "@/components/shared/row-actions";
import { SearchInput } from "@/components/shared/search-input";
import { NoResultsState } from "@/components/shared/states";
import { publicationTone, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useFilterInAddress } from "@/hooks/use-address";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { siteHref } from "@/utils/site-url";
import { normalizeSearch } from "@/utils/text";
import { pathOf } from "./page-address";
import { languageChecks } from "./page-checks";
import { missingNeeds, type PageForm, type PageModel, type SavedPage } from "./page-model";

const STATES = ["all", "draft", "online"] as const;
/** Up to this number everything is on the screen: a search would be in the way. */
const FEW = 6;
const DONE = { publish: "published", unpublish: "unpublished", delete: "deleted" } as const;

type Question<D> = { kind: keyof typeof DONE | "notReady"; page: D; isOpen: boolean };

type PageListProps<F extends PageForm, D extends SavedPage> = {
  model: PageModel<F, D>;
  pages: readonly D[];
  /** Address of the list: "/admin/destinations". */
  list: string;
  photoOf: (page: D) => string | null | undefined;
  detailsOf: (page: D) => string | undefined;
  /** What goes away with a page, and what stays. */
  deleteNote: string;
  store: { update: (id: string, changes: object) => Promise<unknown>; remove: (id: string) => Promise<unknown>; isBusy: boolean };
};

/** The destinations, or the travel guides: the state of each page, what is left to write, and what can be done with it. */
export function PageList<F extends PageForm, D extends SavedPage>({ model, pages, list, photoOf, detailsOf, deleteNote, store }: PageListProps<F, D>) {
  const { t } = useTranslation("destinations");
  const { t: tContent } = useTranslation("content");
  const [status, setStatus] = useFilterInAddress("status");
  const [query, setQuery] = useState("");
  const { question, ask, close, confirm, actionsOf } = usePageActions(model, list, store);
  const [writing] = useWritingLocale();
  const notesOf = useNotes(model);
  const state = STATES.find((item) => item === status?.toLowerCase()) ?? "all";
  const needle = normalizeSearch(useDeferredValue(query));
  const isFiltered = state !== "all" || query.trim() !== "";

  const [name] = model.pageTexts;
  const nameOf = (page: D, form: F) => String(form.texts[writing][name]).trim() || model.nameOf(page);
  const rows = useMemo(() => pages.map((page) => ({ page, form: model.toForm(page) })), [model, pages]);
  const shown = rows.filter(({ page, form }) => {
    const isInState = state === "all" || model.isOnline(page) === (state === "online");
    return isInState && CONTENT_LOCALES.some((locale) => normalizeSearch(String(form.texts[locale][name])).includes(needle));
  });
  const reset = () => {
    setQuery("");
    setStatus(null);
  };

  return (
    <>
      {(pages.length > FEW || isFiltered) && (
        <ListToolbar
          search={<SearchInput value={query} onChange={setQuery} placeholder={t("page.list.searchPlaceholder")} />}
          filters={
            <FilterSelect
              label={t("page.list.state")}
              value={state}
              onValueChange={(next) => setStatus(next === "all" ? null : next)}
              options={STATES.map((value) => ({ value, label: t(`page.list.${value}`) }))}
            />
          }
          isFiltered={isFiltered}
          onReset={reset}
        />
      )}
      {shown.length === 0 ? (
        <NoResultsState onReset={reset} />
      ) : (
        <ul className="divide-y rounded-md border">
          {shown.map(({ page, form }) => {
            const isOnline = model.isOnline(page);
            return (
              <ContentRow
                key={page.id}
                photo={photoOf(page)}
                name={nameOf(page, form)}
                href={`${list}/${page.id}/edit`}
                badge={<StatusBadge tone={publicationTone(isOnline)}>{tContent(isOnline ? "publishing.online" : "publishing.draft")}</StatusBadge>}
                details={detailsOf(page)}
                notes={notesOf(page, form)}
                shortcuts={
                  !isOnline && (
                    <Button variant="outline" size="sm" onClick={() => ask("publish", page)}>
                      {t("page.actions.publish")}
                    </Button>
                  )
                }
                menu={<RowActions label={t("page.actions.label", { name: nameOf(page, form) })} actions={actionsOf(page)} />}
              />
            );
          })}
        </ul>
      )}
      {question && (
        <PageQuestion
          question={question}
          name={nameOf(question.page, model.toForm(question.page))}
          // The first note says what is missing.
          note={question.kind === "delete" ? deleteNote : question.kind === "notReady" ? notesOf(question.page, model.toForm(question.page))[0] : undefined}
          isLoading={store.isBusy}
          onClose={close}
          onConfirm={() => void confirm()}
        />
      )}
    </>
  );
}

type PageQuestionProps<D> = { question: Question<D>; name: string; note?: string; isLoading: boolean; onClose: () => void; onConfirm: () => void };

function PageQuestion<D>({ question: { kind, isOpen }, name, note, isLoading, onClose, onConfirm }: PageQuestionProps<D>) {
  const { t } = useTranslation("destinations");
  const dialog = {
    open: isOpen,
    onOpenChange: (next: boolean) => !next && onClose(),
    title: t(`page.questions.${kind}.title`, { name }),
    description: note ?? (kind === "publish" || kind === "unpublish" ? t(`page.questions.${kind}.description`) : undefined),
    isLoading,
    onConfirm,
  };
  if (kind === "delete") return <ConfirmDeleteDialog {...dialog} />;
  return <ConfirmDialog {...dialog} confirmLabel={kind === "notReady" ? t("page.questions.notReady.open") : t(`page.actions.${kind}`)} />;
}

/** What can be done to a page from the list, with the question asked before. Its words stay while the window closes. */
function usePageActions<F extends PageForm, D extends SavedPage>(model: PageModel<F, D>, list: string, store: PageListProps<F, D>["store"]) {
  const { t } = useTranslation("destinations");
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const [writing] = useWritingLocale();
  const [question, setQuestion] = useState<Question<D> | null>(null);

  const open = (page: D) => router.push(`${list}/${page.id}/edit`);
  const ask = (kind: keyof typeof DONE, page: D) =>
    setQuestion({ page, isOpen: true, kind: kind === "publish" && missingNeeds(model, model.toForm(page)).length > 0 ? "notReady" : kind });
  const close = useCallback(() => setQuestion((current) => current && { ...current, isOpen: false }), []);
  // Pages stay mounted: a question left open would still cover the screen when the page comes back.
  useLayoutEffect(() => close, [close]);

  const confirm = async () => {
    if (!question) return;
    const { kind, page } = question;
    if (kind === "notReady") return open(page);
    try {
      if (kind === "delete") await store.remove(page.id);
      else await store.update(page.id, model.publication(kind === "publish"));
      toast.success(t(`page.toasts.${DONE[kind]}`));
      close();
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const actionsOf = (page: D): RowAction[] => {
    const view = () => window.open(siteHref(pathOf(model.kind, page.slug, writing)), "_blank", "noopener");
    return [
      { key: "edit", label: t("page.actions.edit"), icon: Pencil, onSelect: () => open(page) },
      ...(model.isOnline(page)
        ? [
            { key: "view", label: t("page.actions.view"), icon: ExternalLink, onSelect: view },
            { key: "unpublish", label: t("page.actions.unpublish"), icon: EyeOff, onSelect: () => ask("unpublish", page) },
          ]
        : [{ key: "publish", label: t("page.actions.publish"), icon: Eye, onSelect: () => ask("publish", page) }]),
      { key: "delete", label: t("page.actions.delete"), icon: Trash2, onSelect: () => ask("delete", page), destructive: true, separated: true },
    ];
  };

  return { question, ask, close, confirm, actionsOf };
}

/** What is left to do: what the page lacks, then the languages to translate. */
function useNotes<F extends PageForm, D extends SavedPage>(model: PageModel<F, D>) {
  const { t, i18n } = useTranslation("destinations");
  const { t: tx } = useTranslation("experiences");
  return (page: D, form: F) => {
    const needs = missingNeeds(model, form).map(({ need }) => t(`page.list.needs.${need}`));
    const languages = languageChecks({ ...model, texts: form.texts }).flatMap(({ isDone, locale }) => (isDone || !locale ? [] : [tx(`languages.name.${locale}`)]));
    return [
      needs.length > 0 && t(model.isOnline(page) ? "page.list.toAdd" : "page.list.missing", { list: listInWords(needs, i18n.language) }),
      languages.length > 0 && t("page.list.untranslated", { list: listInWords(languages, i18n.language) }),
    ].filter((note) => note !== false);
  };
}
