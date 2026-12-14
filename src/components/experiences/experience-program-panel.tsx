"use client";

import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { EXPERIENCE_LEVELS } from "@/modules/experiences/experience.schema";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import type { ExperienceFormValues } from "./experience-form-model";

type ExperienceProgramPanelProps = {
  fieldId: (field: string) => string;
  values: ExperienceFormValues;
  errors: FieldErrors;
  setField: <K extends keyof ExperienceFormValues>(field: K, value: ExperienceFormValues[K]) => void;
};

/** "Program" tab: what the trip card of the public site shows besides the description. */
export function ExperienceProgramPanel({ fieldId, values, errors, setField }: ExperienceProgramPanelProps) {
  const { t } = useTranslation("experiences");

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_22rem]">
      <FormSection title={t("form.sections.program")} description={t("form.sections.programDescription")}>
        <FormField
          id={fieldId("itinerary")}
          label={t("form.fields.itinerary")}
          hint={t("form.fields.itineraryHint")}
          error={errors.itinerary}
        >
          <Textarea
            {...fieldA11y(fieldId("itinerary"), { error: errors.itinerary, hint: true })}
            rows={8}
            value={values.itinerary}
            onChange={(event) => setField("itinerary", event.target.value)}
          />
        </FormField>

        <FormField
          id={fieldId("included")}
          label={t("form.fields.included")}
          hint={t("form.fields.includedHint")}
          error={errors.included}
        >
          <Textarea
            {...fieldA11y(fieldId("included"), { error: errors.included, hint: true })}
            rows={3}
            value={values.included}
            onChange={(event) => setField("included", event.target.value)}
          />
        </FormField>
      </FormSection>

      <FormSection title={t("form.sections.practical")} description={t("form.sections.practicalDescription")}>
        <FormField id={fieldId("level")} label={t("form.fields.level")} error={errors.level}>
          <Select value={values.level} onValueChange={(value) => setField("level", value)}>
            <SelectTrigger {...fieldA11y(fieldId("level"), { error: errors.level })} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {EXPERIENCE_LEVELS.map((level) => (
                <SelectItem key={level} value={String(level)}>
                  {t(`levels.${level}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormField>

        <FormField
          id={fieldId("startPoint")}
          label={t("form.fields.startPoint")}
          hint={t("form.fields.startPointHint")}
          error={errors.startPoint}
        >
          <Input
            {...fieldA11y(fieldId("startPoint"), { error: errors.startPoint, hint: true })}
            value={values.startPoint}
            onChange={(event) => setField("startPoint", event.target.value)}
            placeholder={t("form.fields.startPointPlaceholder")}
          />
        </FormField>
      </FormSection>
    </div>
  );
}
