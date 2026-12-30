"use client";

import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import { FormField } from "@/components/shared/form-field";
import { ImageUploader } from "@/components/shared/image-uploader";
import { Button } from "@/components/ui/button";
import { DEFAULT_MEALS_IMAGE } from "@/modules/settings/settings.schema";
import { LineField } from "@/components/shared/line-field";
import { toImage } from "./settings-model";
import { fieldId, type SettingsFormApi } from "./use-settings-form";

/** The photo next to "Repas" on the home page. */
export function MealsSection({ api: { form, errors, change } }: { api: SettingsFormApi }) {
  const { t } = useTranslation("settings");
  const id = fieldId("mealsImage");
  const { mealsImage } = form;
  // The site describes its own photo itself, in every language.
  const isOwnPhoto = mealsImage?.kind === "existing" && mealsImage.url === DEFAULT_MEALS_IMAGE;

  return (
    <FoldedSection title={t("meals.title")} hint={t("meals.description")}>
      <FormField id={id} label={t("meals.photo")} hint={t("meals.photoHint")} error={errors.mealsImage}>
        <ImageUploader
          id={id}
          value={mealsImage}
          alt={form.mealsImageAlt}
          describedBy={`${id}-hint`}
          onChange={(photo) => change({ mealsImage: photo }, "mealsImage")}
        />
      </FormField>
      {!isOwnPhoto && (
        <Button type="button" variant="outline" className="justify-self-start" onClick={() => change({ mealsImage: toImage(DEFAULT_MEALS_IMAGE) }, "mealsImage")}>
          {t("meals.reset")}
        </Button>
      )}
      {mealsImage && !isOwnPhoto && (
        <LineField
          id={fieldId("mealsImageAlt")}
          label={t("meals.alt")}
          hint={t("meals.altHint")}
          maxLength={191}
          value={form.mealsImageAlt}
          error={errors.mealsImageAlt}
          onChange={(mealsImageAlt) => change({ mealsImageAlt }, "mealsImageAlt")}
        />
      )}
    </FoldedSection>
  );
}
