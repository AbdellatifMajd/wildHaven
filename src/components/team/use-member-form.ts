"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useSavedToast } from "@/components/content/use-saved-toast";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormSession } from "@/hooks/use-form-session";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { useCreateTeamMemberMutation, useUpdateTeamMemberMutation } from "@/store/api/team-api";
import type { TeamMemberDTO } from "@/types/entities";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { focusField } from "@/utils/focus-field";
import { revokePreview } from "@/utils/images";
import { withPhoto } from "@/utils/photo-body";
import { clearError, issueMessage, type FieldErrors } from "@/utils/validation";
import { isChanged, MEMBER_TEXTS, memberIssues, needsOf, toChanges, toForm, type MemberForm, type MemberTextField } from "./member-model";

/** `keep` leaves the publication as it is. */
export type SaveIntent = "keep" | "publish" | "unpublish";

/** Path of a field in the form, from its name in the API. */
const toPath = (field: string) => (field in MEMBER_TEXTS ? `texts.en.${field}` : field);

/** State of the form of a member: values, errors by path ("name", "texts.fr.bio"), saving. */
export function useMemberForm(member?: TeamMemberDTO) {
  const { t } = useTranslation("team");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const showSaved = useSavedToast();
  const session = useFormSession(member, toForm, isChanged);
  const { saved, opened, form, update } = session;
  const [errors, setErrors] = useState<FieldErrors>({});
  const [createMember, createState] = useCreateTeamMemberMutation();
  const [updateMember, updateState] = useUpdateTeamMemberMutation();
  const isSaving = createState.isLoading || updateState.isLoading;

  // Unique per entity: pages kept alive by Activity must not share element ids.
  const fieldId = (path: string) => `member-${member?.id ?? "new"}-${path}`;
  /** Whoever takes back their agreement leaves the site with the next save. */
  const isOnline = !!saved?.published && form.hasConsent;

  const set = <K extends keyof MemberForm>(field: K, value: MemberForm[K]) => {
    update(() => ({ [field]: value }) as Pick<MemberForm, K>);
    setErrors((current) => clearError(current, field));
  };

  const setText = (locale: ContentLocale, field: MemberTextField, value: string) => {
    update(({ texts }) => ({ texts: { ...texts, [locale]: { ...texts[locale], [field]: value } } }));
    setErrors((current) => clearError(current, `texts.${locale}.${field}`));
  };

  const showErrors = (next: FieldErrors) => {
    flushSync(() => setErrors(next));
    const [first] = Object.keys(next);
    if (first) focusField(fieldId(first));
  };

  /** Starts again from `source` (nothing: an empty form). Gives the texts whose translations are to be read again. */
  const reset = (source?: TeamMemberDTO) => {
    if (form.photo?.kind === "new") revokePreview(form.photo.previewUrl);
    setErrors({});
    return session.restart(source);
  };

  const isPublicAfter = (intent: SaveIntent) => intent === "publish" || (intent === "keep" && isOnline);

  /** Whether the form can be saved this way; otherwise, shows the first field to correct. */
  const validate = (intent: SaveIntent) => {
    const found: FieldErrors = {};
    for (const { path, issue } of memberIssues(form)) {
      found[path] ??= path === "name" && !form.name.trim() ? t("errors.name") : issueMessage(issue, tc);
    }
    for (const need of isPublicAfter(intent) ? needsOf(form) : []) found[toPath(need)] ??= t(`errors.${need}`);
    if (!hasChanges(found)) return true;
    showErrors(found);
    toast.error(intent === "publish" ? t("toasts.notReady") : tc("toasts.fixErrors"));
    return false;
  };

  /** The saved member, or null when it was refused. */
  const save = async (intent: SaveIntent = "keep"): Promise<TeamMemberDTO | null> => {
    if (isSaving || !validate(intent)) return null;
    const published = isPublicAfter(intent);
    try {
      if (!saved) {
        const created = await createMember(withPhoto({ ...toChanges(opened, form), name: form.name, published }, form.photo)).unwrap();
        toast.success(t(published ? "toasts.published" : "toasts.draftSaved"));
        return created;
      }
      const changes = { ...toChanges(opened, form, saved), ...(published !== saved.published && { published }) };
      const body = withPhoto(changes, form.photo);
      if (body === changes && !hasChanges(changes)) {
        toast.info(tc("toasts.noChanges"));
        return saved;
      }
      const updated = await updateMember({ id: saved.id, changes: body }).unwrap();
      const toRead = reset(updated).map((field) => t(`form.fields.${field as MemberTextField}`));
      const isMoved = published !== saved.published;
      showSaved(t(isMoved ? (published ? "toasts.published" : "toasts.unpublished") : published ? "toasts.updated" : "toasts.draftSaved"), toRead);
      return updated;
    } catch (error) {
      const { fieldErrors } = getApiError(error);
      const entries = Object.entries(firstFieldErrors(fieldErrors)).map(([field, message]) => [toPath(field), message] as const);
      showErrors(Object.fromEntries(entries));
      toast.error(errorMessage(error));
      return null;
    }
  };

  return { ...session, errors, isSaving, isOnline, fieldId, set, setText, validate, save, reset };
}

export type MemberFormApi = ReturnType<typeof useMemberForm>;
