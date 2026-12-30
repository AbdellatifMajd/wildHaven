"use client";

import { useCallback, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useNewerVersion } from "@/components/content/use-newer-version";
import { useSavedToast } from "@/components/content/use-saved-toast";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormLanguages } from "@/hooks/use-form-languages";
import { useFormSession } from "@/hooks/use-form-session";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { isWritten, type TextValue } from "@/modules/shared/text-fields";
import type { GalleryItem, ImageValue } from "@/types/images";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { closestId, focusField } from "@/utils/focus-field";
import { revokePreview } from "@/utils/images";
import { issueMessage, type FieldErrors } from "@/utils/validation";
import {
  changesBetween,
  missingNeeds,
  nameIn,
  SEARCH_FIELDS,
  toChanges,
  toFormPath,
  type FieldOf,
  type PageForm,
  type PageModel,
  type SavedPage,
} from "./page-model";

/** `keep` leaves the publication as it is. */
export type SaveIntent = "keep" | "publish" | "unpublish";

/** Where the page is stored. What the hook gives has been checked by the model. */
export type PageStore<D> = {
  create: (body: object) => Promise<D>;
  update: (id: string, changes: object) => Promise<D>;
  /** The page as it is stored now. */
  read: (id: string) => Promise<D>;
  isSaving: boolean;
};

/**
 * State of the form of a destination or of a travel guide: values, language being written, errors
 * by path ("texts.fr.name", "gallery.0.fr"), saving. Every control has the id `fieldId(path)`.
 * `labelOf`: the name of each text in the dashboard.
 */
export function usePageForm<F extends PageForm, D extends SavedPage>(
  model: PageModel<F, D>,
  stored: D | undefined,
  store: PageStore<D>,
  labelOf: (field: FieldOf<F>) => string,
) {
  const { t } = useTranslation("destinations");
  const { t: tc } = useTranslation();
  const { t: tx } = useTranslation("experiences");
  const { t: tContent } = useTranslation("content");
  const errorMessage = useErrorMessage();
  const showSaved = useSavedToast();
  const isChanged = useCallback((before: F, after: F) => hasChanges(toChanges(model, before, after)), [model]);
  const session = useFormSession<D | undefined, F>(stored, model.toForm, isChanged);
  const { saved, opened, form } = session;
  const [errors, setErrors] = useState<FieldErrors>({});
  const { showLocale, showPhotoLocale, ...languages } = useFormLanguages();
  const { locale } = languages;
  /** Looking at the Google result in another language does not change the one being written. */
  const [searchLocale, setSearchLocale] = useState<ContentLocale | null>(null);
  const isOnline = !!saved && model.isOnline(saved);
  const [name] = model.pageTexts;

  // Unique per entity: pages kept alive by Activity must not share element ids.
  const fieldId = (path: string) => `${model.kind}-${stored?.id ?? "new"}-${path}`;

  const newer = useNewerVersion({
    saved,
    read: store.read,
    rebase: session.rebase,
    nameOf: ([root, language, field]) =>
      root === "texts" ? `${labelOf(field as FieldOf<F>)} ${tx(`languages.in.${language as ContentLocale}`)}` : tContent("newer.other"),
    noticeId: fieldId("newer"),
  });

  const clearErrors = (path: string) =>
    setErrors((current) => {
      const kept = Object.entries(current).filter(([key]) => key !== path && !key.startsWith(`${path}.`));
      return kept.length === Object.keys(current).length ? current : Object.fromEntries(kept);
    });

  /** Changes several values at once; `path` is the field whose error goes away. */
  const update = (change: (form: F) => Partial<F>, path?: string) => {
    session.update(change);
    if (path) clearErrors(path);
  };

  const set = <K extends keyof F & string>(field: K, value: F[K]) => update(() => ({ [field]: value }) as unknown as Partial<F>, field);

  const setText = (language: ContentLocale, field: FieldOf<F>, value: TextValue) =>
    update(
      ({ texts }) => ({ texts: { ...texts, [language]: { ...texts[language], [field]: value } } }) as unknown as Partial<F>,
      `texts.${language}.${field}`,
    );

  /**
   * Makes a field appear. A text in another language is next to its source, among the translations;
   * without a source, the form opens that language. A photo keeps its other descriptions.
   */
  const show = (path: string) => {
    const [root, first, second] = path.split(".");
    const language = CONTENT_LOCALES.find((item) => item === (root === "gallery" ? second : first));
    if (!language || (root !== "texts" && root !== "gallery")) return;
    if (root === "gallery") showPhotoLocale(language);
    else if (SEARCH_FIELDS.includes(second)) setSearchLocale(language);
    else if (language !== locale && !isWritten(form.texts[locale][second])) showLocale(language);
  };

  /** Shows a field, wherever it is, and moves there. */
  const goTo = (path: string) => {
    flushSync(() => show(path));
    focusField(closestId(fieldId, path));
  };

  const showErrors = (next: FieldErrors) => {
    flushSync(() => setErrors(next));
    const [first] = Object.keys(next);
    if (first) goTo(first);
  };

  /** Starts again from `source` (nothing: an empty form), without the previews of unsent files. Gives the texts to read again. */
  const restart = (source?: D) => {
    const { gallery = [], cover } = form as { gallery?: readonly GalleryItem[]; cover?: ImageValue | null };
    for (const image of [...gallery, cover]) if (image?.kind === "new") revokePreview(image.previewUrl);
    setErrors({});
    return session.restart(source);
  };

  const isPublicAfter = (intent: SaveIntent) => intent === "publish" || (intent === "keep" && isOnline);

  /** What prevents saving (a value that cannot be stored) or publishing (something it needs is missing). */
  const findErrors = (next: F, isPublic: boolean) => {
    const found: FieldErrors = {};
    const isUnnamed = !nameIn(next.texts, name);
    if (isUnnamed) found[`texts.${locale}.${name}`] = t(`page.nameFirst.${model.kind}`);
    for (const { path, issue } of model.issuesOf(next)) {
      // A missing name is asked once, in the language being written.
      if (!isUnnamed || path !== `texts.en.${name}`) found[path] ??= issueMessage(issue, tc);
    }
    if (!isPublic) return found;
    // A page that is already online without something it needs can still be corrected.
    const known = isOnline ? missingNeeds(model, opened).map(({ need }) => need) : [];
    for (const { need, path } of missingNeeds(model, next)) if (!known.includes(need)) found[path] ??= t(`page.needs.${need}`);
    return found;
  };

  /** Whether the form can be saved this way; otherwise, shows the first field to correct. */
  const validate = (intent: SaveIntent, next = form) => {
    const found = findErrors(next, isPublicAfter(intent));
    if (!hasChanges(found)) return true;
    showErrors(found);
    toast.error(intent === "publish" ? tx("toasts.notReady") : tc("toasts.fixErrors"));
    return false;
  };

  const showRefusal = (error: unknown) => {
    const { code, fieldErrors } = getApiError(error);
    if (code === "CHANGED") return newer.refuse();
    const isAddress = code === "CONFLICT" || "slug" in fieldErrors;
    if (isAddress) showErrors({ slug: tx("checks.address") });
    else if (code === "VALIDATION_ERROR") {
      const entries = Object.entries(firstFieldErrors(fieldErrors));
      showErrors(Object.fromEntries(entries.map(([field, message]) => [toFormPath(model.specs, name, form.texts, [field]), message])));
    }
    toast.error(isAddress ? tx("checks.address") : errorMessage(error));
  };

  /**
   * Saves the form, with what was decided in a question just before (`change`). Gives the saved
   * page, or null when it was refused. Whoever creates a page then opens its own form.
   */
  const save = async (intent: SaveIntent = "keep", change: Partial<F> = {}): Promise<D | null> => {
    const next = { ...form, ...change };
    if (store.isSaving || !validate(intent, next)) return null;
    const isPublic = isPublicAfter(intent);
    const changes = {
      ...(saved ? toChanges(model, opened, next) : changesBetween(model.toPayload(opened), model.toPayload(next))),
      ...(isPublic !== isOnline && model.publication(isPublic)),
    };
    if (saved && !hasChanges(changes)) {
      toast.info(tc("toasts.noChanges"));
      return saved;
    }
    try {
      const result = saved
        ? await store.update(saved.id, model.toBody(next, { ...changes, updatedAt: saved.updatedAt }))
        : await store.create(model.toBody(next, changes));
      const toRead = saved ? restart(result) : [];
      const message = isPublic === isOnline ? (isPublic ? "updated" : "draftSaved") : isPublic ? "published" : "unpublished";
      showSaved(t(`page.toasts.${message}`), toRead.map((field) => labelOf(field as FieldOf<F>)));
      return result;
    } catch (error) {
      showRefusal(error);
      return null;
    }
  };

  return {
    ...session,
    model,
    labelOf,
    errors,
    newer,
    isSaving: store.isSaving,
    isOnline,
    ...languages,
    searchLocale: searchLocale ?? locale,
    setSearchLocale,
    fieldId,
    set,
    setText,
    update,
    goTo,
    validate,
    save,
    restart,
  };
}

/** What every part of the form receives. */
export type PageFormApi<F extends PageForm, D extends SavedPage> = ReturnType<typeof usePageForm<F, D>>;
