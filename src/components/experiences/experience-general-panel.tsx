"use client";

import { Plus, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { useFormatters } from "@/hooks/use-formatters";
import { experienceTypes } from "@/modules/experiences/experience.schema";
import { fieldA11y, type FieldErrors } from "@/utils/validation";
import {
  lowestTierPrice,
  newPricingRow,
  type ExperienceFormValues,
  type PricingRow,
} from "./experience-form-model";

type SetField = <K extends keyof ExperienceFormValues>(field: K, value: ExperienceFormValues[K]) => void;

type ExperienceGeneralPanelProps = {
  fieldId: (field: string) => string;
  values: ExperienceFormValues;
  errors: FieldErrors;
  setField: SetField;
};

/** Switch with a label and a hint, as in the publication section. */
function SwitchRow({
  id,
  label,
  hint,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="space-y-1">
        <Label htmlFor={id}>{label}</Label>
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} aria-describedby={`${id}-hint`} />
    </div>
  );
}

/** "Price by group size" table: one row per tier (from / to people, price per person). */
function PricingEditor({
  id,
  rows,
  error,
  onChange,
}: {
  id: string;
  rows: PricingRow[];
  error?: string;
  onChange: (rows: PricingRow[]) => void;
}) {
  const { t } = useTranslation("experiences");
  const update = (key: string, field: keyof Omit<PricingRow, "key">, value: string) =>
    onChange(rows.map((row) => (row.key === key ? { ...row, [field]: value } : row)));

  return (
    <div className="space-y-2" role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint${error ? ` ${id}-error` : ""}`}>
      <div className="space-y-1">
        <p id={`${id}-label`} className="text-13 font-medium">
          {t("form.fields.pricing")}
        </p>
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {t("form.fields.pricingHint")}
        </p>
      </div>
      {rows.length > 0 && (
        <div className="grid grid-cols-[1fr_1fr_1.4fr_auto] items-center gap-1.5 text-xs text-muted-foreground">
          <span>{t("form.fields.tierFrom")}</span>
          <span>{t("form.fields.tierTo")}</span>
          <span>{t("form.fields.tierPrice")}</span>
          <span className="w-7" />
          {rows.map((row, index) => (
            <div key={row.key} className="contents">
              <Input
                id={index === 0 ? id : undefined}
                aria-label={`${t("form.fields.tierFrom")} (${index + 1})`}
                aria-invalid={error ? true : undefined}
                inputMode="numeric"
                value={row.minPeople}
                onChange={(event) => update(row.key, "minPeople", event.target.value)}
                className="tabular-nums"
              />
              <Input
                aria-label={`${t("form.fields.tierTo")} (${index + 1})`}
                aria-invalid={error ? true : undefined}
                inputMode="numeric"
                value={row.maxPeople}
                onChange={(event) => update(row.key, "maxPeople", event.target.value)}
                className="tabular-nums"
              />
              <Input
                aria-label={`${t("form.fields.tierPrice")} (${index + 1})`}
                aria-invalid={error ? true : undefined}
                inputMode="numeric"
                value={row.price}
                onChange={(event) => update(row.key, "price", event.target.value)}
                className="tabular-nums"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={t("form.fields.removeTier", { index: index + 1 })}
                onClick={() => onChange(rows.filter((item) => item.key !== row.key))}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        id={rows.length === 0 ? id : undefined}
        onClick={() => onChange([...rows, newPricingRow()])}
      >
        <Plus aria-hidden="true" />
        {t("form.fields.addTier")}
      </Button>
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** "General" tab: business information in the main column; prices, length and publication aside. */
export function ExperienceGeneralPanel({ fieldId, values, errors, setField }: ExperienceGeneralPanelProps) {
  const { t } = useTranslation("experiences");
  const format = useFormatters();
  const tierPrice = values.pricing.length > 0 ? lowestTierPrice(values.pricing) : undefined;

  return (
    <div className="grid items-start gap-4 @4xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid gap-4">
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
            hint={t("form.fields.descriptionHint")}
            error={errors.description}
          >
            <Textarea
              {...fieldA11y(fieldId("description"), { error: errors.description, hint: true })}
              aria-required
              rows={6}
              value={values.description}
              onChange={(event) => setField("description", event.target.value)}
              placeholder={t("form.fields.descriptionPlaceholder")}
            />
          </FormField>
        </FormSection>

        <FormSection title={t("form.sections.pricing")} description={t("form.sections.pricingDescription")}>
          <PricingEditor
            id={fieldId("pricing")}
            rows={values.pricing}
            error={errors.pricing}
            onChange={(rows) => setField("pricing", rows)}
          />

          {values.pricing.length > 0 ? (
            <p className="text-13 text-muted-foreground">
              {t("form.fields.priceFromDerived")}{" "}
              <span className="font-semibold text-foreground tabular-nums">
                {tierPrice !== undefined ? format.price(tierPrice) : "—"}
              </span>
            </p>
          ) : (
            <FormField
              id={fieldId("priceFrom")}
              label={t("form.fields.priceFrom")}
              required
              hint={t("form.fields.priceFromHint")}
              error={errors.priceFrom}
            >
              <div className="relative sm:w-64">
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
          )}

          <SwitchRow
            id={fieldId("childrenDiscount")}
            label={t("form.fields.childrenDiscount")}
            hint={t("form.fields.childrenDiscountHint")}
            checked={values.childrenDiscount}
            onCheckedChange={(checked) => setField("childrenDiscount", checked)}
          />
        </FormSection>
      </div>

      <div className="grid gap-4">
        <FormSection title={t("form.sections.length")} description={t("form.sections.lengthDescription")}>
          <FormField id={fieldId("days")} label={t("form.fields.days")} required error={errors.days}>
            <Input
              {...fieldA11y(fieldId("days"), { error: errors.days })}
              aria-required
              inputMode="numeric"
              autoComplete="off"
              value={values.days}
              onChange={(event) => setField("days", event.target.value)}
              className="w-28 tabular-nums"
            />
          </FormField>
        </FormSection>

        <FormSection
          title={t("form.sections.publication")}
          description={t("form.sections.publicationDescription")}
        >
          <SwitchRow
            id={fieldId("published")}
            label={t("form.fields.published")}
            hint={t("form.fields.publishedHint")}
            checked={values.published}
            onCheckedChange={(checked) => setField("published", checked)}
          />
          <SwitchRow
            id={fieldId("featured")}
            label={t("form.fields.featured")}
            hint={t("form.fields.featuredHint")}
            checked={values.featured}
            onCheckedChange={(checked) => setField("featured", checked)}
          />
          <FormField
            id={fieldId("sortOrder")}
            label={t("form.fields.sortOrder")}
            hint={t("form.fields.sortOrderHint")}
            error={errors.sortOrder}
          >
            <Input
              {...fieldA11y(fieldId("sortOrder"), { error: errors.sortOrder, hint: true })}
              inputMode="numeric"
              autoComplete="off"
              value={values.sortOrder}
              onChange={(event) => setField("sortOrder", event.target.value)}
              className="w-28 tabular-nums"
            />
          </FormField>
        </FormSection>
      </div>
    </div>
  );
}
