"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FormActions } from "@/components/shared/form-actions";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { ImageGalleryUploader } from "@/components/shared/image-gallery-uploader";
import { ImageUploader } from "@/components/shared/image-uploader";
import { SeoSection, type SeoValues } from "@/components/shared/seo-section";
import { useErrorMessage } from "@/hooks/use-error-message";
import { experienceTypes } from "@/modules/experiences/experience.schema";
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
  EXPERIENCE_FIELDS,
  experienceFieldsSchema,
  newGalleryBytes,
  toCandidate,
  toCreateFormData,
  toFormValues,
  toGallery,
  toOgImage,
  toUpdateChanges,
  type ExperienceFormValues,
} from "./experience-form-model";

const LIST_HREF = "/admin/experiences";

type ExperienceFormProps = { mode: "create" } | { mode: "edit"; experience: ExperienceDTO };

/**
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

  const showErrors = (fieldErrors: FieldErrors) => {
    setErrors(fieldErrors);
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
    setValues(toFormValues());
    setGallery([]);
    setOgImage(null);
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const result = validateWith(experienceFieldsSchema, toCandidate(values), tc);
    if (!result.success) {
      showErrors(result.errors);
      toast.error(tc("toasts.fixErrors"));
      return;
    }

    try {
      if (!isEdit) {
        await createExperience(toCreateFormData(result.data, gallery, ogImage)).unwrap();
        toast.success(t("toasts.created"));
        resetAfterCreate();
      } else {
        const changes = toUpdateChanges(experience, result.data, gallery);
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

  return (
    <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-6">
      <FormSection
        title={t("form.sections.general")}
        description={t("form.sections.generalDescription")}
      >
        <FormField id={fieldId("title")} label={t("form.fields.title")} required error={errors.title}>
          <Input
            {...fieldA11y(fieldId("title"), { error: errors.title })}
            aria-required
            value={values.title}
            onChange={(event) => setField("title", event.target.value)}
            placeholder={t("form.fields.titlePlaceholder")}
          />
        </FormField>

        <FormField id={fieldId("type")} label={t("form.fields.type")} required error={errors.type}>
          <Select
            // "" shows the placeholder while keeping the Select controlled.
            value={values.type}
            onValueChange={(value) => {
              const type = experienceTypes.find((item) => item === value);
              if (type) setField("type", type);
            }}
          >
            <SelectTrigger
              {...fieldA11y(fieldId("type"), { error: errors.type })}
              aria-required
              className="sm:w-64"
            >
              <SelectValue placeholder={t("form.fields.typePlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              {experienceTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {t(`types.${type}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <FormField
          id={fieldId("description")}
          label={t("form.fields.description")}
          required
          error={errors.description}
        >
          <Textarea
            {...fieldA11y(fieldId("description"), { error: errors.description })}
            aria-required
            rows={6}
            value={values.description}
            onChange={(event) => setField("description", event.target.value)}
            placeholder={t("form.fields.descriptionPlaceholder")}
          />
        </FormField>
      </FormSection>

      <FormSection
        title={t("form.sections.pricing")}
        description={t("form.sections.pricingDescription")}
        className="sm:grid-cols-2"
      >
        <FormField
          id={fieldId("priceFrom")}
          label={t("form.fields.priceFrom")}
          required
          hint={t("form.fields.priceFromHint")}
          error={errors.priceFrom}
        >
          <div className="relative">
            <Input
              {...fieldA11y(fieldId("priceFrom"), { error: errors.priceFrom, hint: true })}
              aria-required
              inputMode="numeric"
              autoComplete="off"
              value={values.priceFrom}
              onChange={(event) => setField("priceFrom", event.target.value)}
              className="pr-14 tabular-nums"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted-foreground">
              MAD
            </span>
          </div>
        </FormField>

        <FormField id={fieldId("duration")} label={t("form.fields.duration")} required error={errors.duration}>
          <Input
            {...fieldA11y(fieldId("duration"), { error: errors.duration })}
            aria-required
            value={values.duration}
            onChange={(event) => setField("duration", event.target.value)}
            placeholder={t("form.fields.durationPlaceholder")}
          />
        </FormField>
      </FormSection>

      <FormSection
        title={t("form.sections.gallery")}
        description={t("form.sections.galleryDescription")}
      >
        <ImageGalleryUploader
          id={fieldId("images")}
          items={gallery}
          onChange={setGallery}
          allowAdd={!isEdit}
          reservedBytes={ogImage?.kind === "new" ? ogImage.file.size : 0}
          notice={
            isEdit ? `${t("form.galleryEditNotice")} ${t("form.removedFilesNotice")}` : undefined
          }
        />
      </FormSection>

      <FormSection
        title={t("form.sections.publication")}
        description={t("form.sections.publicationDescription")}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <Label htmlFor={fieldId("published")}>{t("form.fields.published")}</Label>
            <p id={`${fieldId("published")}-hint`} className="text-xs text-muted-foreground">
              {t("form.fields.publishedHint")}
            </p>
          </div>
          <Switch
            id={fieldId("published")}
            checked={values.published}
            onCheckedChange={(checked) => setField("published", checked)}
            aria-describedby={`${fieldId("published")}-hint`}
          />
        </div>
      </FormSection>

      <SeoSection
        formId={formId}
        mode={isEdit ? "edit" : "create"}
        currentSlug={experience?.slug}
        values={seoValues}
        onChange={(field, value) => setField(field, value)}
        errors={errors}
        title={values.title}
        fallbackDescription={values.description}
        pathPrefix="/experiences/"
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

      <FormActions
        cancelHref={LIST_HREF}
        submitLabel={t(isEdit ? "form.submitEdit" : "form.submitCreate")}
        isSubmitting={isSubmitting}
      />
    </form>
  );
}
