"use client";

import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import { PhotoTexts } from "@/components/content/photo-texts";
import { FormField } from "@/components/shared/form-field";
import { ImageGalleryUploader } from "@/components/shared/image-gallery-uploader";
import { imageSrc, newImageBytes } from "@/types/images";
import { fieldA11y } from "@/utils/validation";
import { ExperienceAssistant } from "./experience-assistant";
import { FocalPointPicker } from "./focal-point-picker";
import { withGallery } from "./model";
import type { ExperienceFormApi } from "./use-experience-form";

/** The photos in their order, what each one shows and the framing of the first one. */
export function PhotosField({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const { form, opened, errors, fieldId, update, set, photoLocales } = api;
  const id = fieldId("gallery");
  const [cover] = form.gallery;
  // The gallery says it itself as soon as it has a photo.
  const hint = cover ? undefined : t("form.photos.hint");

  return (
    <div className="grid grid-cols-1 gap-3">
      <FormField id={id} label={t("form.fields.photos")} hint={hint} error={errors.gallery}>
        <ImageGalleryUploader
          id={id}
          items={form.gallery}
          onChange={(gallery) => update((current) => withGallery(current, gallery, opened), "gallery")}
          onUndo={
            form.gallery === opened.gallery ? undefined : () => update((current) => withGallery(current, opened.gallery, opened), "gallery")
          }
          reservedBytes={newImageBytes([form.ogImage])}
          describedBy={fieldA11y(id, { error: errors.gallery, hint: !!hint })["aria-describedby"]}
          renderField={({ id: photo }, index) => (
            <PhotoTexts
              locales={photoLocales}
              texts={form.alts[photo]}
              idOf={(locale) => fieldId(`gallery.${index}.${locale}`)}
              errorOf={(locale) => errors[`gallery.${index}.${locale}`]}
              onChange={(locale, text) =>
                update(({ alts }) => ({ alts: { ...alts, [photo]: { ...alts[photo], [locale]: text } } }), `gallery.${index}.${locale}`)
              }
            />
          )}
        />
      </FormField>

      {/* Only a photo that is already saved can be looked at. */}
      {form.gallery.some(({ kind }) => kind === "existing") && (
        <div className="justify-self-start">
          <ExperienceAssistant api={api} fields={[]} task="alts" label={t("form.photos.suggest")} />
        </div>
      )}

      {cover && (
        <details className="group rounded-md border">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-md px-4 text-13 font-medium transition-colors duration-150 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/40 [&::-webkit-details-marker]:hidden">
            {t("form.photos.frame")}
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="grid gap-3 px-4 pt-1 pb-4">
            <p className="text-13 text-foreground-secondary">{t("form.photos.frameHint")}</p>
            <FocalPointPicker src={imageSrc(cover)} value={form.imagePosition} onChange={(position) => set("imagePosition", position)} />
          </div>
        </details>
      )}
    </div>
  );
}
