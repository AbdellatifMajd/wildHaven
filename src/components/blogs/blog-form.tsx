"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormActions } from "@/components/shared/form-actions";
import { FormField, focusFirstError } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { ImageUploader } from "@/components/shared/image-uploader";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { SeoSection, type SeoValues } from "@/components/shared/seo-section";
import { useErrorMessage } from "@/hooks/use-error-message";
import { usePermissions } from "@/hooks/use-permissions";
import { blogStatuses } from "@/modules/blogs/blog.schema";
import { useCreateBlogMutation, useUpdateBlogMutation } from "@/store/api/blogs-api";
import type { BlogDTO } from "@/types/entities";
import { imageSrc, type ImageValue } from "@/types/images";
import { firstFieldErrors, getApiError } from "@/utils/api-error";
import { hasChanges } from "@/utils/diff";
import { revokePreview } from "@/utils/images";
import { stripHtml } from "@/utils/text";
import { clearError, fieldA11y, validateWith, type FieldErrors } from "@/utils/validation";
import {
  BLOG_FIELDS,
  blogFieldsSchema,
  CONTENT_MIN_LENGTH,
  toCandidate,
  toCreateFormData,
  toFormValues,
  toImage,
  toUpdateChanges,
  type BlogFormValues,
} from "./blog-form-model";

const LIST_HREF = "/admin/blogs";

type BlogFormProps = { mode: "create" } | { mode: "edit"; blog: BlogDTO };

/**
 * Create: multipart POST (cover and Open Graph files).
 * Edit: JSON PATCH of the changed fields; images cannot be replaced (the
 * PATCH route accepts stored paths only).
 */
export function BlogForm(props: BlogFormProps) {
  const { t } = useTranslation("blogs");
  const { t: tc, i18n } = useTranslation();
  const router = useRouter();
  const errorMessage = useErrorMessage();
  const { user } = usePermissions();
  const blog = props.mode === "edit" ? props.blog : undefined;
  const isEdit = blog !== undefined;
  // Unique per entity: pages kept alive by Activity must not share element ids.
  const formId = blog ? `blog-${blog.id}` : "blog-new";
  const fieldId = (field: string) => `${formId}-${field}`;

  const [values, setValues] = useState<BlogFormValues>(() => toFormValues(blog));
  const [cover, setCover] = useState<ImageValue | null>(() => toImage(blog?.coverImage));
  const [ogImage, setOgImage] = useState<ImageValue | null>(() => toImage(blog?.ogImage));
  const [errors, setErrors] = useState<FieldErrors>({});

  const [createBlog, createState] = useCreateBlogMutation();
  const [updateBlog, updateState] = useUpdateBlogMutation();
  const isSubmitting = createState.isLoading || updateState.isLoading;

  const setField = <K extends keyof BlogFormValues>(field: K, value: BlogFormValues[K]) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => clearError(current, field));
  };

  const showErrors = (fieldErrors: FieldErrors) => {
    setErrors(fieldErrors);
    focusFirstError(formId, BLOG_FIELDS, fieldErrors);
  };

  /** Backend schema, plus a check that the content has visible text. */
  const validate = () => {
    const result = validateWith(blogFieldsSchema, toCandidate(values), tc);
    const fieldErrors: FieldErrors = result.success ? {} : { ...result.errors };
    if (stripHtml(values.content) === "") {
      fieldErrors.content = tc("validation.required");
    } else if (fieldErrors.content) {
      // The backend minimum applies to the stored HTML string.
      fieldErrors.content = t("form.contentTooShort", { min: CONTENT_MIN_LENGTH });
    }
    if (!result.success || Object.keys(fieldErrors).length > 0) {
      return { ok: false as const, errors: fieldErrors };
    }
    return { ok: true as const, data: result.data };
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
    if (cover?.kind === "new") revokePreview(cover.previewUrl);
    if (ogImage?.kind === "new") revokePreview(ogImage.previewUrl);
    setValues(toFormValues());
    setCover(null);
    setOgImage(null);
    setErrors({});
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || !user) return;

    const result = validate();
    if (!result.ok) {
      showErrors(result.errors);
      toast.error(tc("toasts.fixErrors"));
      return;
    }

    try {
      if (!isEdit) {
        await createBlog(toCreateFormData(result.data, user.id, cover, ogImage)).unwrap();
        toast.success(t("toasts.created"));
        resetAfterCreate();
      } else {
        const changes = toUpdateChanges(blog, values, result.data);
        if (!hasChanges(changes)) {
          toast.info(tc("toasts.noChanges"));
          return;
        }
        await updateBlog({ id: blog.id, changes }).unwrap();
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
  // Mirrors the backend: without an Open Graph file, the cover is used.
  const ogPreview = ogImage ?? cover;
  const newCoverBytes = cover?.kind === "new" ? cover.file.size : 0;
  const newOgBytes = ogImage?.kind === "new" ? ogImage.file.size : 0;

  return (
    <form id={formId} noValidate onSubmit={handleSubmit} className="space-y-6">
      <FormSection title={t("form.sections.content")} description={t("form.sections.contentDescription")}>
        <FormField id={fieldId("title")} label={t("form.fields.title")} required error={errors.title}>
          <Input
            {...fieldA11y(fieldId("title"), { error: errors.title })}
            aria-required
            value={values.title}
            onChange={(event) => setField("title", event.target.value)}
            placeholder={t("form.fields.titlePlaceholder")}
          />
        </FormField>

        <FormField id={fieldId("content")} label={t("form.fields.content")} required error={errors.content}>
          <RichTextEditor
            // Remount on language change so the placeholder follows the UI language.
            key={i18n.language}
            id={fieldId("content")}
            value={values.content}
            onChange={(html) => setField("content", html)}
            invalid={Boolean(errors.content)}
            describedBy={errors.content ? `${fieldId("content")}-error` : undefined}
          />
        </FormField>
      </FormSection>

      <FormSection title={t("form.sections.cover")} description={t("form.sections.coverDescription")}>
        <FormField id={fieldId("coverImage")} label={t("form.fields.coverImage")} error={errors.coverImage}>
          <ImageUploader
            id={fieldId("coverImage")}
            value={cover}
            onChange={setCover}
            alt={t("form.fields.coverImage")}
            locked={isEdit}
            lockedNotice={t("form.coverEditNotice")}
            emptyLabel={t("form.noCover")}
            reservedBytes={newOgBytes}
          />
        </FormField>
      </FormSection>

      <FormSection
        title={t("form.sections.publication")}
        description={t("form.sections.publicationDescription")}
        className="sm:grid-cols-2"
      >
        <FormField id={fieldId("status")} label={t("form.fields.status")} required error={errors.status}>
          <Select
            value={values.status}
            onValueChange={(value) => {
              const status = blogStatuses.find((item) => item === value);
              if (status) setField("status", status);
            }}
          >
            <SelectTrigger {...fieldA11y(fieldId("status"), { error: errors.status })}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {blogStatuses.map((status) => (
                <SelectItem key={status} value={status}>
                  {t(`status.${status}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <FormField
          id={fieldId("publishedAt")}
          label={t("form.fields.publishedAt")}
          hint={t(isEdit ? "form.fields.publishedAtEditHint" : "form.fields.publishedAtHint")}
          error={errors.publishedAt}
        >
          <Input
            {...fieldA11y(fieldId("publishedAt"), { error: errors.publishedAt, hint: true })}
            type="datetime-local"
            value={values.publishedAt}
            onChange={(event) => setField("publishedAt", event.target.value)}
          />
        </FormField>
      </FormSection>

      <SeoSection
        formId={formId}
        mode={isEdit ? "edit" : "create"}
        currentSlug={blog?.slug}
        values={seoValues}
        onChange={(field, value) => setField(field, value)}
        errors={errors}
        title={values.title}
        fallbackDescription={stripHtml(values.content)}
        pathPrefix="/blog/"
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
              reservedBytes={newCoverBytes}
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
