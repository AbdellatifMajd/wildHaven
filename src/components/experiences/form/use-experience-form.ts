"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useNewerVersion } from "@/components/content/use-newer-version";
import { useSavedToast } from "@/components/content/use-saved-toast";
import { useErrorMessage } from "@/hooks/use-error-message";
import type { FormLanguages } from "@/hooks/use-form-languages";
import { useFormSession } from "@/hooks/use-form-session";
import type { ExperienceTextField, ExperienceTexts } from "@/modules/experiences/experience.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { useCreateExperienceMutation, useLazyGetExperienceQuery, useUpdateExperienceMutation } from "@/store/api/experiences-api";
import type { ExperienceDTO } from "@/types/entities";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { closestId, focusField } from "@/utils/focus-field";
import { revokePreview } from "@/utils/images";
import { issueMessage, type FieldErrors } from "@/utils/validation";
import { mapProblems } from "../map/map-model";
import type { Tracing } from "../route/use-tracing";
import { blockingChecks, stepOf } from "./checks";
import {
  baseTitle,
  formIssues,
  isUnfinishedRow,
  toChanges,
  toCreateBody,
  toCreation,
  toForm,
  toFormPath,
  toUpdateBody,
  TYPING_RULES,
  type ExperienceForm,
} from "./model";

/** Whether something would be lost by leaving: a text typed and then erased is not a change. */
const isChanged = (opened: ExperienceForm, form: ExperienceForm, saved?: ExperienceDTO) =>
  form.pricing.some(isUnfinishedRow) ||
  (saved ? hasChanges(toChanges(saved, form, opened)) : JSON.stringify(toCreation(form)) !== JSON.stringify(toCreation(opened)));

/** `keep` leaves the publication as it is. */
export type SaveIntent = "keep" | "publish" | "unpublish";

/**
 * State of the experience form, shared by its three steps: values, errors, saving. Every
 * control has the id `fieldId(path)`, its errors are at `errors[path]` ("texts.fr.title",
 * "level", "gallery"…). `writing` is the language being written; `show` puts a field on the
 * screen (see `placeOf`).
 *
 * Pages stay mounted (hidden) after navigation: a session is opened again after each save, so
 * that the form always starts from what is really stored.
 */
export function useExperienceForm(
  experience: ExperienceDTO | undefined,
  writing: ContentLocale,
  show: (path: string, form: ExperienceForm, isWrong: boolean) => void,
) {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const showSaved = useSavedToast();
  // Unique per entity: pages kept alive by Activity must not share element ids.
  const formId = experience ? `experience-${experience.id}` : "experience-new";
  const fieldId = (path: string) => `${formId}-${path}`;

  const session = useFormSession(experience, toForm, isChanged, TYPING_RULES);
  const { saved, opened, form } = session;
  const [errors, setErrors] = useState<FieldErrors>({});

  const [createExperience, createState] = useCreateExperienceMutation();
  const [updateExperience, updateState] = useUpdateExperienceMutation();
  const [readExperience] = useLazyGetExperienceQuery();
  const isSaving = createState.isLoading || updateState.isLoading;

  const nameOfText = (field: string) => t(`form.fields.${field as ExperienceTextField}`);
  const newer = useNewerVersion({
    saved,
    read: (id) => readExperience(id).unwrap(),
    rebase: session.rebase,
    /** "Description en français", or the step where the value is. */
    nameOf: ([root, language, field]) =>
      root === "texts" ? `${nameOfText(field)} ${t(`languages.in.${language as ContentLocale}`)}` : t(`form.steps.${stepOf(root)}`),
    noticeId: fieldId("newer"),
  });

  const clearErrors = (path: string) =>
    setErrors((current) => {
      const kept = Object.entries(current).filter(([key]) => key !== path && !key.startsWith(`${path}.`));
      return kept.length === Object.keys(current).length ? current : Object.fromEntries(kept);
    });

  /** Changes several values at once; `path` is the field whose error goes away. */
  const update = (change: (form: ExperienceForm) => Partial<ExperienceForm>, path?: string) => {
    session.update(change);
    if (path) clearErrors(path);
  };

  const set = <K extends keyof ExperienceForm>(field: K, value: ExperienceForm[K]) =>
    update(() => ({ [field]: value }) as Pick<ExperienceForm, K>, field);

  const setText = <F extends ExperienceTextField>(locale: ContentLocale, field: F, value: ExperienceTexts[F]) =>
    update(
      ({ texts }) => ({ texts: { ...texts, [locale]: { ...texts[locale], [field]: value } } }),
      `texts.${locale}.${field}`,
    );

  /** Starts again from `source` (nothing: an empty form), without the previews of unsent files. Gives the texts to read again. */
  const restart = (source?: ExperienceDTO) => {
    for (const image of [...form.gallery, form.ogImage]) if (image?.kind === "new") revokePreview(image.previewUrl);
    setErrors({});
    return session.restart(source);
  };

  /** Shows a field, wherever it is, and moves there. */
  const goTo = (path: string, isWrong = path in errors) => {
    flushSync(() => show(path, form, isWrong));
    focusField(closestId(fieldId, path));
  };

  const showErrors = (next: FieldErrors) => {
    flushSync(() => setErrors(next));
    const [first] = Object.keys(next);
    if (first) goTo(first, true);
  };

  const isPublicAfter = (intent: SaveIntent) => intent === "publish" || (intent === "keep" && !!saved?.published);

  /** What prevents saving (a value that cannot be stored) or publishing (an essential is missing). */
  const findErrors = (next: ExperienceForm, isPublic: boolean): FieldErrors => {
    const found: FieldErrors = {};
    const isUnnamed = !baseTitle(next.texts);
    if (isUnnamed) found[`texts.${writing}.title`] = t("form.nameFirst");
    for (const { path, issue } of formIssues(next)) {
      // A missing name is asked once, in the language being written.
      if (!isUnnamed || path !== "texts.en.title") found[path] ??= issueMessage(issue, tc);
    }
    const wrongPlaces = new Set(mapProblems(next.map, next.days).map(({ index }) => index)).size;
    if (wrongPlaces > 0) found.map = t("form.mapInvalid", { count: wrongPlaces });
    if (!isPublic) return found;
    for (const { id, path } of blockingChecks(next, saved?.published ? opened : undefined)) found[path] ??= t(`checks.${id}`);
    return found;
  };

  /** Whether the form can be saved this way; otherwise, shows the first field to correct. */
  const validate = (intent: SaveIntent, next = form) => {
    const found = findErrors(next, isPublicAfter(intent));
    if (!hasChanges(found)) return true;
    showErrors(found);
    toast.error(intent === "publish" ? t("toasts.notReady") : tc("toasts.fixErrors"));
    return false;
  };

  const handleApiError = (error: unknown) => {
    const { code, fieldErrors } = getApiError(error);
    if (code === "CHANGED") return newer.refuse();
    const isAddress = code === "CONFLICT" || "slug" in fieldErrors;
    if (isAddress) showErrors({ slug: t("checks.address") });
    else if (code === "VALIDATION_ERROR") {
      const entries = Object.entries(firstFieldErrors(fieldErrors));
      showErrors(Object.fromEntries(entries.map(([field, message]) => [toFormPath([field], form), message])));
    }
    toast.error(isAddress ? t("checks.address") : errorMessage(error));
  };

  /**
   * Saves the form, with what was decided in a question just before (`change`). Gives the saved
   * experience, or null when it was refused. Whoever creates an experience then opens its own page.
   */
  const save = async (intent: SaveIntent = "keep", change: Partial<ExperienceForm> = {}): Promise<ExperienceDTO | null> => {
    const next = { ...form, ...change };
    if (isSaving || !validate(intent, next)) return null;
    const isPublic = isPublicAfter(intent);
    try {
      if (!saved) {
        const created = await createExperience(toCreateBody(next, isPublic)).unwrap();
        toast.success(t(isPublic ? "toasts.published" : "toasts.draftSaved"));
        return created;
      }
      const changes = { ...toChanges(saved, next, opened), ...(isPublic !== saved.published && { published: isPublic }) };
      if (!hasChanges(changes)) {
        toast.info(tc("toasts.noChanges"));
        return saved;
      }
      const body = toUpdateBody({ ...changes, updatedAt: saved.updatedAt }, next);
      const updated = await updateExperience({ id: saved.id, changes: body }).unwrap();
      const message = intent === "keep" ? (isPublic ? "updated" : "draftSaved") : intent === "publish" ? "published" : "unpublished";
      showSaved(t(`toasts.${message}`), restart(updated).map(nameOfText));
      return updated;
    } catch (error) {
      handleApiError(error);
      return null;
    }
  };

  return {
    ...session,
    errors,
    isSaving,
    newer,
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

/** What every step of the form receives. */
export type ExperienceFormApi = ReturnType<typeof useExperienceForm> & FormLanguages & { tracing: Tracing };
