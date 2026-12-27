"use client";

import { useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { FormActions } from "@/components/shared/form-actions";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { firstTabWithError, FormTabs, type FormTab } from "@/components/shared/form-tabs";
import { ImageUploader } from "@/components/shared/image-uploader";
import { SeoSection, type SeoValues } from "@/components/shared/seo-section";
import { useErrorMessage } from "@/hooks/use-error-message";
import {
  useCreateExperienceMutation,
  useUpdateExperienceMutation,
} from "@/store/api/experiences-api";
import type { ExperienceDTO } from "@/types/entities";
import { imageSrc, newImageBytes } from "@/types/images";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { revokePreview } from "@/utils/images";
import { clearError, validateWith, type FieldErrors } from "@/utils/validation";
import {
  EXPERIENCE_FIELD_TABS,
  EXPERIENCE_FIELDS,
  EXPERIENCE_TABS,
  toCandidate,
  toCreateFormData,
  toDraft,
  toUpdateBody,
  toUpdateChanges,
  translationKey,
  validateTranslations,
  type ExperienceDraft,
  type ExperienceFields,
  type ExperienceFormValues,
  type TranslationField,
} from "./experience-form-model";
import { ExperienceGeneralPanel } from "./experience-general-panel";
import { ExperienceImagesPanel } from "./experience-images-panel";
import { ExperienceProgramPanel } from "./experience-program-panel";
import { ExperienceTranslationsPanel } from "./experience-translations-panel";
import { ExperienceMapPanel } from "./map/experience-map-panel";
import { GoogleMapField } from "./map/google-map-field";
import { mapProblems } from "./map/map-model";
import type { TranslationLocale } from "@/modules/experiences/experience.schema";

const LIST_HREF = "/admin/experiences";

type ExperienceFormProps = { mode: "create" } | { mode: "edit"; experience: ExperienceDTO };

/** What was saved, the form as it was opened on it, and the form as it is now. */
type Session = { saved?: ExperienceDTO; opened: ExperienceDraft; draft: ExperienceDraft };

const openSession = (saved?: ExperienceDTO): Session => {
  const draft = toDraft(saved);
  return { saved, opened: draft, draft };
};

/**
 * One form split into General / Program / Map / Images / SEO / Translations tabs.
 * Create: multipart POST with the selected files. Edit: PATCH of the changed fields, with
 * the new files when there are some.
 *
 * Pages stay mounted (hidden) after navigation: the form opens a new session after each
 * save and cancel, so that it can be used again at once, on what is really saved.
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
  const [session, setSession] = useState(() => openSession(experience));
  const [errors, setErrors] = useState<FieldErrors>({});
  const { saved, opened, draft } = session;
  const { values, map, gallery, ogImage } = draft;

  const [createExperience, createState] = useCreateExperienceMutation();
  const [updateExperience, updateState] = useUpdateExperienceMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  // Changed elsewhere since (published from the list, another admin) and nothing typed here: start from it.
  if (experience && saved && experience.updatedAt > saved.updatedAt && draft === opened) {
    setSession(openSession(experience));
  }

  const update = (change: (draft: ExperienceDraft) => Partial<ExperienceDraft>, field?: string) => {
    setSession((current) => ({ ...current, draft: { ...current.draft, ...change(current.draft) } }));
    if (field) setErrors((current) => clearError(current, field));
  };

  const setField = <K extends keyof ExperienceFormValues>(field: K, value: ExperienceFormValues[K]) =>
    update((current) => ({ values: { ...current.values, [field]: value } }), field);

  const setTranslation = (locale: TranslationLocale, field: TranslationField, value: string) =>
    update(({ values: current }) => {
      const translation = { ...current.translations[locale], [field]: value };
      return { values: { ...current, translations: { ...current.translations, [locale]: translation } } };
    }, translationKey(locale, field));

  /** Starts again from `source` (nothing: an empty form) and drops the previews of unsent files. */
  const restart = (source?: ExperienceDTO) => {
    for (const image of [...gallery, ogImage]) if (image?.kind === "new") revokePreview(image.previewUrl);
    setTab("general");
    setErrors({});
    setSession(openSession(source));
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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const { schema, candidate } = toCandidate(values);
    const result = validateWith<ExperienceFields>(schema, candidate, tc);
    const translations = validateTranslations(values, tc);
    const isMapInvalid = mapProblems(map, Number(values.days)).length > 0;
    if (!result.success || !translations.success || isMapInvalid) {
      showErrors({
        ...(result.success ? {} : result.errors),
        ...(translations.success ? {} : translations.errors),
        ...(isMapInvalid && { map: t("map.invalid") }),
      });
      toast.error(tc("toasts.fixErrors"));
      return;
    }

    try {
      if (!saved) {
        await createExperience(toCreateFormData(result.data, translations.data, draft)).unwrap();
        toast.success(t("toasts.created"));
        restart();
      } else {
        const changes = toUpdateChanges(saved, result.data, translations.data, draft);
        if (!hasChanges(changes)) {
          toast.info(tc("toasts.noChanges"));
          return;
        }
        restart(await updateExperience({ id: saved.id, changes: toUpdateBody(changes, draft) }).unwrap());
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

  const seoPanel = (
    <SeoSection
      formId={formId}
      mode={isEdit ? "edit" : "create"}
      currentSlug={saved?.slug}
      values={seoValues}
      onChange={(field, value) => setField(field, value)}
      errors={errors}
      title={values.title}
      fallbackDescription={values.description}
      pathPrefix={values.type === "TOUR" ? "/treks/" : "/excursions/"}
      ogPreviewSrc={ogPreview ? imageSrc(ogPreview) : null}
      ogImageField={
        <FormField
          id={fieldId("ogImage")}
          label={tc("seo.ogImage")}
          hint={tc("seo.ogImageHint", { fallback: t("form.ogFallback") })}
          error={errors.ogImage}
        >
          <ImageUploader
            id={fieldId("ogImage")}
            value={ogImage}
            onChange={(image) => update(() => ({ ogImage: image }), "ogImage")}
            alt={tc("seo.ogImage")}
            reservedBytes={newImageBytes(gallery)}
            describedBy={`${fieldId("ogImage")}-hint`}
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
          map: (
            <div className="grid gap-4">
              <GoogleMapField
                id={fieldId("googleMap")}
                value={values.googleMap}
                error={errors.googleMap}
                onChange={(value) => setField("googleMap", value)}
              />
              <ExperienceMapPanel
                // A new session has its own stops: the tab starts again on the first one.
                key={saved?.updatedAt}
                id={fieldId("map")}
                map={map}
                days={Number(values.days) || 1}
                gallery={gallery}
                error={errors.map}
                isActive={tab === "map"}
                onChange={(change) => update((current) => ({ map: change(current.map) }))}
              />
            </div>
          ),
          images: (
            <ExperienceImagesPanel
              fieldId={fieldId}
              values={values}
              errors={errors}
              setField={setField}
              gallery={gallery}
              onGalleryChange={(items) => update(() => ({ gallery: items }), "images")}
              onUndo={gallery === opened.gallery ? undefined : () => update(() => ({ gallery: opened.gallery }), "images")}
              reservedBytes={newImageBytes([ogImage])}
            />
          ),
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
        onCancel={() => restart(saved)}
        submitLabel={t(isEdit ? "form.submitEdit" : "form.submitCreate")}
        isSubmitting={isSubmitting}
      />
    </form>
  );
}
