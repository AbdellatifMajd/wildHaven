"use client";

import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { FormActions } from "@/components/shared/form-actions";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Input } from "@/components/ui/input";
import { firstTabWithError, FormTabs, type FormTab } from "@/components/shared/form-tabs";
import { ImageGalleryUploader } from "@/components/shared/image-gallery-uploader";
import { ImageUploader } from "@/components/shared/image-uploader";
import { SeoSection, type SeoValues } from "@/components/shared/seo-section";
import { useErrorMessage } from "@/hooks/use-error-message";
import {
  useCreateExperienceMutation,
  useUpdateExperienceMutation,
} from "@/store/api/experiences-api";
import type { ExperienceDTO } from "@/types/entities";
import { imageSrc, type GalleryItem, type ImageValue } from "@/types/images";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { revokePreview } from "@/utils/images";
import { clearError, fieldA11y, validateWith, type FieldErrors } from "@/utils/validation";
import {
  EXPERIENCE_FIELD_TABS,
  EXPERIENCE_FIELDS,
  EXPERIENCE_TABS,
  newGalleryBytes,
  toCandidate,
  toCreateFormData,
  toFormValues,
  toGallery,
  toOgImage,
  toUpdateChanges,
  translationKey,
  validateTranslations,
  type ExperienceFields,
  type ExperienceFormValues,
  type TranslationField,
} from "./experience-form-model";
import { ExperienceGeneralPanel } from "./experience-general-panel";
import { ExperienceProgramPanel } from "./experience-program-panel";
import { ExperienceTranslationsPanel } from "./experience-translations-panel";
import type { TranslationLocale } from "@/modules/experiences/experience.schema";

const LIST_HREF = "/admin/experiences";

type ExperienceFormProps = { mode: "create" } | { mode: "edit"; experience: ExperienceDTO };

/**
 * One form split into General / Program / Images / SEO / Translations tabs.
 * Create: multipart POST with the selected files.
 * Edit: JSON PATCH of the changed fields; saved images can be reordered or
 * removed but not added (the PATCH route does not accept files).
 */
export function ExperienceForm(props: ExperienceFormProps) {
  const { t } = useTranslation("experiences");
  const { t: tc } = useTranslation();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const experience = props.mode === "edit" ? props.experience : undefined;
  const isEdit = experience !== undefined;
  // Unique per entity: pages kept alive by Activity must not share element ids.
  const formId = experience ? `experience-${experience.id}` : "experience-new";
  const fieldId = (field: string) => `${formId}-${field}`;

  const [tab, setTab] = useState<FormTab>("general");
  const [values, setValues] = useState<ExperienceFormValues>(() => toFormValues(experience));
  const [gallery, setGallery] = useState<GalleryItem[]>(() => toGallery(experience));
  const [ogImage, setOgImage] = useState<ImageValue | null>(() => toOgImage(experience));
  const [errors, setErrors] = useState<FieldErrors>({});

  const [createExperience, createState] = useCreateExperienceMutation();
  const [updateExperience, updateState] = useUpdateExperienceMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const setField = <K extends keyof ExperienceFormValues>(field: K, value: ExperienceFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };

  const setTranslation = (locale: TranslationLocale, field: TranslationField, value: string) => {
    setValues((current) => ({
      ...current,
      translations: { ...current.translations, [locale]: { ...current.translations[locale], [field]: value } },
    }));
    setErrors((current) => clearError(current, translationKey(locale, field)));
  };

  /** Shows the errors, opens the first invalid tab and focuses its first invalid field. */
  const showErrors = (fieldErrors: FieldErrors) => {
    setErrors(fieldErrors);
    const invalidTab = firstTabWithError(EXPERIENCE_FIELD_TABS, fieldErrors);
    if (invalidTab) flushSync(() => setTab(invalidTab));
    focusFirstError(formId, EXPERIENCE_FIELDS, fieldErrors);
  };

  const handleApiError = (error: unknown) => {
    const info = getApiError(error);
    if (info.code === "CONFLICT") {
      showErrors({ slug: t("toasts.slugConflict") });
      toast.error(t("toasts.slugConflict"));
    } else if (info.code === "VALIDATION_ERROR") {
      showErrors(firstFieldErrors(info.fieldErrors));
      toast.error(errorMessage(error));
    } else {
      toast.error(errorMessage(error));
    }
  };

  const resetAfterCreate = () => {
    gallery.forEach((item) => item.kind === "new" && revokePreview(item.previewUrl));
    if (ogImage?.kind === "new") revokePreview(ogImage.previewUrl);
    // The page stays mounted (hidden) after navigation: start the next creation clean.
    setTab("general");
    setValues(toFormValues());
    setGallery([]);
    setOgImage(null);
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const { schema, candidate } = toCandidate(values);
    const result = validateWith<ExperienceFields>(schema, candidate, tc);
    const translations = validateTranslations(values, tc);
    if (!result.success || !translations.success) {
      showErrors({ ...(result.success ? {} : result.errors), ...(translations.success ? {} : translations.errors) });
      toast.error(tc("toasts.fixErrors"));
      return;
    }

    try {
      if (!isEdit) {
        await createExperience(toCreateFormData(result.data, translations.data, gallery, ogImage)).unwrap();
        toast.success(t("toasts.created"));
        resetAfterCreate();
      } else {
        const changes = toUpdateChanges(experience, result.data, translations.data, gallery);
        if (!hasChanges(changes)) {
          toast.info(tc("toasts.noChanges"));
          return;
        }
        await updateExperience({ id: experience.id, changes }).unwrap();
        toast.success(t("toasts.updated"));
      }
      router.push(LIST_HREF);
    } catch (error) {
      handleApiError(error);
    }
  };

  const seoValues: SeoValues = {
    slug: values.slug,
    metaTitle: values.metaTitle,
    metaDescription: values.metaDescription,
  };
  // Mirrors the backend: without an Open Graph file, the first image is used.
  const ogPreview = ogImage ?? gallery[0] ?? null;

  const imagesPanel = (
    <FormSection title={t("form.sections.gallery")} description={t("form.sections.galleryDescription")}>
      <ImageGalleryUploader
        id={fieldId("images")}
        items={gallery}
        onChange={setGallery}
        allowAdd={!isEdit}
        reservedBytes={ogImage?.kind === "new" ? ogImage.file.size : 0}
        notice={isEdit ? `${t("form.galleryEditNotice")} ${t("form.removedFilesNotice")}` : undefined}
      />
      {errors.images && (
        <p id={`${fieldId("images")}-error`} className="text-xs font-medium text-destructive">
          {errors.images}
        </p>
      )}
      <div className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_14rem]">
        <FormField
          id={fieldId("imageAlt")}
          label={t("form.fields.imageAlt")}
          hint={t("form.fields.imageAltHint")}
          error={errors.imageAlt}
        >
          <Input
            {...fieldA11y(fieldId("imageAlt"), { error: errors.imageAlt, hint: true })}
            value={values.imageAlt}
            onChange={(event) => setField("imageAlt", event.target.value)}
          />
        </FormField>
        <FormField
          id={fieldId("imagePosition")}
          label={t("form.fields.imagePosition")}
          hint={t("form.fields.imagePositionHint")}
          error={errors.imagePosition}
        >
          <Input
            {...fieldA11y(fieldId("imagePosition"), { error: errors.imagePosition, hint: true })}
            value={values.imagePosition}
            onChange={(event) => setField("imagePosition", event.target.value)}
            placeholder="50% 50%"
            className="tabular-nums"
          />
        </FormField>
      </div>
    </FormSection>
  );

  const seoPanel = (
    <SeoSection
      formId={formId}
      mode={isEdit ? "edit" : "create"}
      currentSlug={experience?.slug}
      values={seoValues}
      onChange={(field, value) => setField(field, value)}
      errors={errors}
      title={values.title}
      fallbackDescription={values.description}
      // Trips are cards on the public site: /excursions#slug or /treks#slug.
      pathPrefix={values.type === "TOUR" ? "/treks#" : "/excursions#"}
      ogPreviewSrc={ogPreview ? imageSrc(ogPreview) : null}
      ogImageField={
        <FormField
          id={fieldId("ogImage")}
          label={tc("seo.ogImage")}
          hint={isEdit ? undefined : tc("seo.ogImageHint", { fallback: t("form.ogFallback") })}
          error={errors.ogImage}
        >
          <ImageUploader
            id={fieldId("ogImage")}
            value={ogImage}
            onChange={setOgImage}
            alt={tc("seo.ogImage")}
            locked={isEdit}
            lockedNotice={t("form.ogEditNotice")}
            reservedBytes={newGalleryBytes(gallery)}
            describedBy={isEdit ? undefined : `${fieldId("ogImage")}-hint`}
          />
        </FormField>
      }
    />
  );

  return (
    <form id={formId} noValidate onSubmit={handleSubmit} className="flex flex-1 flex-col">
      <FormTabs
        value={tab}
        onValueChange={setTab}
        errors={errors}
        fieldTabs={EXPERIENCE_FIELD_TABS}
        tabs={EXPERIENCE_TABS}
        panels={{
          general: (
            <ExperienceGeneralPanel
              fieldId={fieldId}
              values={values}
              errors={errors}
              setField={setField}
            />
          ),
          program: (
            <ExperienceProgramPanel
              fieldId={fieldId}
              values={values}
              errors={errors}
              setField={setField}
            />
          ),
          images: imagesPanel,
          seo: seoPanel,
          translations: (
            <ExperienceTranslationsPanel
              fieldId={fieldId}
              values={values}
              errors={errors}
              setTranslation={setTranslation}
            />
          ),
        }}
      />
      <FormActions
        cancelHref={LIST_HREF}
        submitLabel={t(isEdit ? "form.submitEdit" : "form.submitCreate")}
        isSubmitting={isSubmitting}
      />
    </form>
  );
}
