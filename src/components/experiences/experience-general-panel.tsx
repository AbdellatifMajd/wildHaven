"use client";

import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { experienceTypes } from "@/modules/experiences/experience.schema";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import type { ExperienceFormValues } from "./experience-form-model";

type ExperienceGeneralPanelProps = {
  fieldId: (field: string) => string;
  values: ExperienceFormValues;
  errors: FieldErrors;
  setField: <K extends keyof ExperienceFormValues>(field: K, value: ExperienceFormValues[K]) => void;
};

/** "General" tab: business information in the main column; price, duration and publication aside. */
export function ExperienceGeneralPanel({ fieldId, values, errors, setField }: ExperienceGeneralPanelProps) {
  const { t } = useTranslation("experiences");

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
      <FormSection title={t("form.sections.general")} description={t("form.sections.generalDescription")}>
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

      <div className="grid gap-4">
        <FormSection
          title={t("form.sections.pricing")}
          description={t("form.sections.pricingDescription")}
          className="@md:grid-cols-2 @4xl:grid-cols-1"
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
              <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-xs text-muted-foreground">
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
      </div>
    </div>
  );
}
