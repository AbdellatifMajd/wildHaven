"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { FormActions } from "@/components/shared/form-actions";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { PageHeader } from "@/components/shared/page-header";
import { FormSkeleton, PageHeaderSkeleton } from "@/components/shared/skeletons";
import { ErrorState } from "@/components/shared/states";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { HOME_PATH } from "@/components/layout/nav-config";
import { useErrorMessage } from "@/hooks/use-error-message";
import { siteSettingsSchema } from "@/modules/settings/settings.schema";
import { useGetSettingsQuery, useUpdateSettingsMutation, type SiteSettingsDTO } from "@/store/api/settings-api";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { clearError, fieldA11y, validateWith, type FieldErrors } from "@/utils/validation";

const FIELDS = ["place", "email", "phones", "whatsapp"] as const;

type Values = { place: string; email: string; phones: string; whatsapp: string };

const toValues = (settings: SiteSettingsDTO): Values => ({
  place: settings.place,
  email: settings.email,
  phones: settings.phones.join("\n"),
  whatsapp: settings.whatsapp,
});

/** Contact details shown on the public site (footer, booking page, WhatsApp button). ADMIN only. */
export function SettingsView() {
  return (
    <RoleGuard permission="settings.manage">
      <SettingsContent />
    </RoleGuard>
  );
}

function SettingsContent() {
  const { data, error, isLoading, refetch } = useGetSettingsQuery();

  if (isLoading) {
    return (
      <>
        <PageHeaderSkeleton />
        <FormSkeleton />
      </>
    );
  }
  if (error || !data) return <ErrorState onRetry={() => void refetch()} />;
  return <SettingsForm key={data.updatedAt ?? "new"} settings={data} />;
}

function SettingsForm({ settings }: { settings: SiteSettingsDTO }) {
  const { t } = useTranslation("settings");
  const { t: tc } = useTranslation();
  const errorMessage = useErrorMessage();
  const formId = "site-settings";
  const fieldId = (field: string) => `${formId}-${field}`;

  const [values, setValues] = useState<Values>(() => toValues(settings));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [updateSettings, { isLoading }] = useUpdateSettingsMutation();

  const setField = (field: keyof Values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };

  const showErrors = (fieldErrors: FieldErrors) => {
    setErrors(fieldErrors);
    focusFirstError(formId, FIELDS, fieldErrors);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    const result = validateWith(
      siteSettingsSchema,
      {
        place: values.place,
        email: values.email,
        phones: values.phones
          .split("\n")
          .map((line) => line.trim())
          .filter(Boolean),
        whatsapp: values.whatsapp.trim(),
      },
      tc,
    );
    if (!result.success) {
      showErrors(result.errors);
      toast.error(tc("toasts.fixErrors"));
      return;
    }

    try {
      await updateSettings(result.data).unwrap();
      toast.success(t("toasts.saved"));
    } catch (error) {
      const info = getApiError(error);
      if (info.code === "VALIDATION_ERROR") showErrors(firstFieldErrors(info.fieldErrors));
      toast.error(errorMessage(error));
    }
  };

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <form id={formId} noValidate onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4 pt-4">
        <FormSection title={t("sections.contact")} description={t("sections.contactDescription")}>
          <FormField id={fieldId("email")} label={t("fields.email")} required error={errors.email}>
            <Input
              {...fieldA11y(fieldId("email"), { error: errors.email })}
              aria-required
              type="email"
              autoComplete="off"
              value={values.email}
              onChange={(event) => setField("email", event.target.value)}
              className="sm:max-w-md"
            />
          </FormField>
          <FormField
            id={fieldId("phones")}
            label={t("fields.phones")}
            hint={t("fields.phonesHint")}
            error={errors.phones}
          >
            <Textarea
              {...fieldA11y(fieldId("phones"), { error: errors.phones, hint: true })}
              rows={3}
              value={values.phones}
              onChange={(event) => setField("phones", event.target.value)}
              className="tabular-nums sm:max-w-md"
            />
          </FormField>
          <FormField
            id={fieldId("whatsapp")}
            label={t("fields.whatsapp")}
            hint={t("fields.whatsappHint")}
            error={errors.whatsapp}
          >
            <Input
              {...fieldA11y(fieldId("whatsapp"), { error: errors.whatsapp, hint: true })}
              inputMode="tel"
              value={values.whatsapp}
              onChange={(event) => setField("whatsapp", event.target.value)}
              placeholder="+212 6XX XXX XXX"
              className="tabular-nums sm:max-w-md"
            />
          </FormField>
          <FormField
            id={fieldId("place")}
            label={t("fields.place")}
            required
            hint={t("fields.placeHint")}
            error={errors.place}
          >
            <Input
              {...fieldA11y(fieldId("place"), { error: errors.place, hint: true })}
              aria-required
              value={values.place}
              onChange={(event) => setField("place", event.target.value)}
              className="sm:max-w-md"
            />
          </FormField>
        </FormSection>
        <FormActions cancelHref={HOME_PATH} submitLabel={tc("actions.save")} isSubmitting={isLoading} />
      </form>
    </>
  );
}
