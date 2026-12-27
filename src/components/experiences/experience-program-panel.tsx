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

/** Multi-line texts, in the order of the public page. */
const TEXTS = [
  { field: "formulas", rows: 3 },
  { field: "itinerary", rows: 8 },
  { field: "included", rows: 4 },
  { field: "extras", rows: 3 },
  { field: "notIncluded", rows: 3 },
  { field: "details", rows: 8 },
] as const;

/** "Program" tab: what the trip card of the public site shows besides the description. */
export function ExperienceProgramPanel({ fieldId, values, errors, setField }: ExperienceProgramPanelProps) {
  const { t } = useTranslation("experiences");

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_22rem]">
      <FormSection title={t("form.sections.program")} description={t("form.sections.programDescription")}>
        {TEXTS.map(({ field, rows }) => (
          <FormField
            key={field}
            id={fieldId(field)}
            label={t(`form.fields.${field}`)}
            hint={t(`form.fields.${field}Hint`)}
            error={errors[field]}
          >
            <Textarea
              {...fieldA11y(fieldId(field), { error: errors[field], hint: true })}
              rows={rows}
              value={values[field]}
              onChange={(event) => setField(field, event.target.value)}
            />
          </FormField>
        ))}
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
