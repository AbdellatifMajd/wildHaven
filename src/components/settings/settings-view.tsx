"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { RoleGuard } from "@/components/auth/role-guard";
import { FormActions } from "@/components/shared/form-actions";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { ImageUploader } from "@/components/shared/image-uploader";
import { PageHeader } from "@/components/shared/page-header";
import {
  FormSkeleton,
  PageHeaderSkeleton,
} from "@/components/shared/skeletons";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { HOME_PATH } from "@/components/layout/nav-config";
import { useErrorMessage } from "@/hooks/use-error-message";
import { DEFAULT_MEALS_IMAGE, siteSettingsSchema, type SiteSettingsInput } from "@/modules/settings/settings.schema";
import {
  useGetSettingsQuery,
  useUpdateSettingsMutation,
  type SiteSettingsDTO,
} from "@/store/api/settings-api";
import type { ImageValue } from "@/types/images";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { toFormData } from "@/utils/form-data";
import {
  clearError,
  fieldA11y,
  validateWith,
  type FieldErrors,
} from "@/utils/validation";

const FIELDS = ["place", "email", "phones", "whatsapp", "whatsapp2", "mealsImage", "mealsImageAlt"] as const;

type Values = {
  place: string;
  email: string;
  phones: string;
  whatsapp: string;
  whatsapp2: string;
  mealsImageAlt: string;
};

const toImage = (url: string): ImageValue | null => (url ? { kind: "existing", url } : null);

/** JSON, or multipart with the new photo: the route then sets its path. */
const toBody = (settings: SiteSettingsInput, photo: ImageValue | null) =>
  photo?.kind === "new"
    ? toFormData({ settings: JSON.stringify(settings) }, { mealsImage: photo.file })
    : { ...settings, mealsImage: photo?.url ?? "" };

const toValues = (settings: SiteSettingsDTO): Values => ({
  place: settings.place,
  email: settings.email,
  phones: settings.phones.join("\n"),
  whatsapp: settings.whatsapp,
  whatsapp2: settings.whatsapp2 ?? "",
  mealsImageAlt: settings.mealsImageAlt,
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
  const [mealsImage, setMealsImage] = useState(() => toImage(settings.mealsImage));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [updateSettings, { isLoading }] = useUpdateSettingsMutation();

  // The site's own photo has its alt text in every language.
  const isDefaultPhoto = mealsImage?.kind === "existing" && mealsImage.url === DEFAULT_MEALS_IMAGE;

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
        whatsapp2: values.whatsapp2.trim(),
        mealsImageAlt: values.mealsImageAlt,
      },
      tc,
    );
    if (!result.success) {
      showErrors(result.errors);
      toast.error(tc("toasts.fixErrors"));
      return;
    }

    try {
      await updateSettings(toBody(result.data, mealsImage)).unwrap();
      toast.success(t("toasts.saved"));
    } catch (error) {
      const info = getApiError(error);
      if (info.code === "VALIDATION_ERROR")
        showErrors(firstFieldErrors(info.fieldErrors));
      toast.error(errorMessage(error));
    }
  };

  return (
    <>
      <PageHeader title={t("title")} description={t("description")} />
      <form
        id={formId}
        noValidate
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col gap-4 pt-4"
      >
        <FormSection
          title={t("sections.contact")}
          description={t("sections.contactDescription")}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField
              id={fieldId("whatsapp")}
              label={`${t("fields.whatsapp")} 1`}
              hint={t("fields.whatsappHint")}
              error={errors.whatsapp}
            >
              <Input
                {...fieldA11y(fieldId("whatsapp"), {
                  error: errors.whatsapp,
                  hint: true,
                })}
                inputMode="tel"
                value={values.whatsapp}
                onChange={(event) => setField("whatsapp", event.target.value)}
                placeholder="+212 6XX XXX XXX"
                className="tabular-nums"
              />
            </FormField>

            <FormField
              id={fieldId("whatsapp2")}
              label={`${t("fields.whatsapp")} 2`}
              hint={t("fields.whatsappHint")}
              error={errors.whatsapp2}
            >
              <Input
                {...fieldA11y(fieldId("whatsapp2"), {
                  error: errors.whatsapp2,
                  hint: true,
                })}
                inputMode="tel"
                value={values.whatsapp2}
                onChange={(event) => setField("whatsapp2", event.target.value)}
                placeholder="+212 6XX XXX XXX"
                className="tabular-nums"
              />
            </FormField>
          </div>
          <FormField
            id={fieldId("phones")}
            label={t("fields.phones")}
            hint={t("fields.phonesHint")}
            error={errors.phones}
          >
            <Textarea
              {...fieldA11y(fieldId("phones"), {
                error: errors.phones,
                hint: true,
              })}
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
              {...fieldA11y(fieldId("whatsapp"), {
                error: errors.whatsapp,
                hint: true,
              })}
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
              {...fieldA11y(fieldId("place"), {
                error: errors.place,
                hint: true,
              })}
              aria-required
              value={values.place}
              onChange={(event) => setField("place", event.target.value)}
              className="sm:max-w-md"
            />
          </FormField>
        </FormSection>
        <FormSection title={t("sections.meals")} description={t("sections.mealsDescription")}>
          <FormField
            id={fieldId("mealsImage")}
            label={t("fields.mealsImage")}
            hint={t("fields.mealsImageHint")}
            error={errors.mealsImage}
          >
            <ImageUploader
              id={fieldId("mealsImage")}
              value={mealsImage}
              onChange={setMealsImage}
              alt={values.mealsImageAlt}
              describedBy={`${fieldId("mealsImage")}-hint`}
            />
          </FormField>
          {!isDefaultPhoto && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="justify-self-start"
              onClick={() => setMealsImage(toImage(DEFAULT_MEALS_IMAGE))}
            >
              {t("fields.mealsImageReset")}
            </Button>
          )}
          {mealsImage && !isDefaultPhoto && (
            <FormField
              id={fieldId("mealsImageAlt")}
              label={t("fields.mealsImageAlt")}
              hint={t("fields.mealsImageAltHint")}
              error={errors.mealsImageAlt}
            >
              <Input
                {...fieldA11y(fieldId("mealsImageAlt"), { error: errors.mealsImageAlt, hint: true })}
                value={values.mealsImageAlt}
                onChange={(event) => setField("mealsImageAlt", event.target.value)}
                className="sm:max-w-md"
              />
            </FormField>
          )}
        </FormSection>
        <FormActions
          cancelHref={HOME_PATH}
          submitLabel={tc("actions.save")}
          isSubmitting={isLoading}
        />
      </form>
    </>
  );
}
