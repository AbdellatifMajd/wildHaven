"use client";

import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { ImageGalleryUploader } from "@/components/shared/image-gallery-uploader";
import { Input } from "@/components/ui/input";
import { imageSrc, type GalleryItem } from "@/types/images";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import type { ExperienceFormValues } from "./experience-form-model";
import { FocalPointPicker } from "./focal-point-picker";

type ExperienceImagesPanelProps = {
  fieldId: (field: string) => string;
  values: ExperienceFormValues;
  errors: FieldErrors;
  setField: (field: "imageAlt" | "imagePosition", value: string) => void;
  gallery: GalleryItem[];
  onGalleryChange: (gallery: GalleryItem[]) => void;
  /** Back to the saved photos; absent when they are unchanged. */
  onUndo?: () => void;
  /** Bytes of the share image, sent in the same request. */
  reservedBytes: number;
};

/** "Images" tab: the gallery, then the alt text and the framing of its first photo, the cover. */
export function ExperienceImagesPanel({
  fieldId,
  values,
  errors,
  setField,
  gallery,
  onGalleryChange,
  onUndo,
  reservedBytes,
}: ExperienceImagesPanelProps) {
  const { t } = useTranslation("experiences");
  const cover = gallery[0];

  return (
    <div className="grid gap-4">
      <FormSection title={t("form.sections.gallery")} description={t("form.sections.galleryDescription")}>
        <ImageGalleryUploader
          id={fieldId("images")}
          items={gallery}
          onChange={onGalleryChange}
          onUndo={onUndo}
          reservedBytes={reservedBytes}
          notice={t("form.removedFilesNotice")}
        />
        {errors.images && (
          <p id={`${fieldId("images")}-error`} role="alert" className="text-xs font-medium text-destructive">
            {errors.images}
          </p>
        )}
      </FormSection>
      <FormSection title={t("form.sections.cover")} description={t("form.sections.coverDescription")}>
        {cover && (
          <FocalPointPicker
            src={imageSrc(cover)}
            value={values.imagePosition}
            onChange={(value) => setField("imagePosition", value)}
          />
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
    </div>
  );
}
