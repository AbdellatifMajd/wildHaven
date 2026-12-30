"use client";

import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useSavedToast } from "@/components/content/use-saved-toast";
import { PROFILE_NAMES } from "@/components/site/content";
import { useErrorMessage } from "@/hooks/use-error-message";
import { useFormSession } from "@/hooks/use-form-session";
import type { ProfileKey } from "@/modules/settings/settings.schema";
import { useUpdateSettingsMutation, type SiteSettingsDTO } from "@/store/api/settings-api";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { focusField } from "@/utils/focus-field";
import { revokePreview } from "@/utils/images";
import { isPhone } from "@/utils/phone";
import { withPhoto } from "@/utils/photo-body";
import { clearError, issueMessage, type FieldErrors } from "@/utils/validation";
import { isChanged, settingsIssues, toForm, toInput, type SettingsForm } from "./settings-model";

export const fieldId = (path: string) => `settings-${path}`;

/** State of the form of the settings: values, errors by path ("email", "phones.1", "profiles.google"), saving. */
export function useSettingsForm(settings: SiteSettingsDTO) {
  const { t } = useTranslation("settings");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const showSaved = useSavedToast();
  const session = useFormSession(settings, toForm, isChanged);
  const { saved, form, isDirty, update } = session;
  const [errors, setErrors] = useState<FieldErrors>({});
  const [updateSettings, { isLoading: isSaving }] = useUpdateSettingsMutation();

  /** `path`: the field whose message is no longer true. */
  const change = (changes: Partial<SettingsForm>, path: string) => {
    update(() => changes);
    setErrors((current) => clearError(current, path));
  };

  /** Rows were added, deleted or moved: their messages would be next to another number. */
  const setPhones = (phones: SettingsForm["phones"]) => {
    update(() => ({ phones }));
    setErrors((current) => Object.fromEntries(Object.entries(current).filter(([path]) => !path.startsWith("phones"))));
  };

  const showErrors = (next: FieldErrors) => {
    flushSync(() => setErrors(next));
    const [first] = Object.keys(next);
    if (first) focusField(fieldId(first));
  };

  const messageOf = ({ path, issue }: ReturnType<typeof settingsIssues>[number]) => {
    if (path.startsWith("phones")) return tc("validation.phone");
    if (path.startsWith("whatsapp")) return isPhone(String(issue.input)) ? t("whatsapp.code") : tc("validation.phone");
    if (path === "place" && issue.code === "too_small") return t("contact.placeMissing");
    if (path.startsWith("profiles") && issue.code !== "too_big") {
      const site = PROFILE_NAMES[path.slice("profiles.".length) as ProfileKey];
      return issue.code === "custom" ? t("profiles.wrongSite", { site }) : t("profiles.invalid");
    }
    return issueMessage(issue, tc);
  };

  /** Starts again from what is saved. Gives the texts whose translations are to be read again. */
  const reset = (source = saved) => {
    if (form.mealsImage?.kind === "new") revokePreview(form.mealsImage.previewUrl);
    setErrors({});
    return session.restart(source);
  };

  /** Whether everything is saved. */
  const save = async () => {
    if (isSaving) return false;
    const found: FieldErrors = {};
    for (const problem of settingsIssues(form)) found[problem.path] ??= messageOf(problem);
    if (hasChanges(found)) {
      showErrors(found);
      toast.error(tc("toasts.fixErrors"));
      return false;
    }
    if (!isDirty) {
      toast.info(tc("toasts.noChanges"));
      return true;
    }
    try {
      const toRead = reset(await updateSettings(withPhoto(toInput(form), form.mealsImage)).unwrap());
      // The presentation is the only text in three languages.
      showSaved(t("toasts.saved"), toRead.map(() => t("about.text")));
      return true;
    } catch (error) {
      showErrors(firstFieldErrors(getApiError(error).fieldErrors));
      toast.error(errorMessage(error));
      return false;
    }
  };

  return { ...session, errors, isSaving, change, setPhones, save, reset };
}

export type SettingsFormApi = ReturnType<typeof useSettingsForm>;
