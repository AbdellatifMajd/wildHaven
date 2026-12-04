"use client";

import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { RichTextEditor } from "@/components/shared/rich-text-editor";
import { blogStatuses } from "@/modules/blogs/blog.schema";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import type { BlogFormValues } from "./blog-form-model";

type BlogGeneralPanelProps = {
  fieldId: (field: string) => string;
  values: BlogFormValues;
  errors: FieldErrors;
  setField: <K extends keyof BlogFormValues>(field: K, value: BlogFormValues[K]) => void;
  isEdit: boolean;
};

/** "General" tab: title and rich text in the main column, publication settings aside. */
export function BlogGeneralPanel({ fieldId, values, errors, setField, isEdit }: BlogGeneralPanelProps) {
  const { t, i18n } = useTranslation("blogs");

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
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

      <FormSection
        title={t("form.sections.publication")}
        description={t("form.sections.publicationDescription")}
        className="@md:grid-cols-2 @4xl:grid-cols-1"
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
    </div>
  );
}
