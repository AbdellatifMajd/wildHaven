"use client";

import { useTranslation } from "react-i18next";
import { FormField } from "@/components/shared/form-field";
import { SwitchRow } from "@/components/shared/switch-row";
import { Input } from "@/components/ui/input";
import { fieldA11y } from "@/utils/validation";
import { isBlankRow, isUnfinishedRow, newPricingRow, type PricingRow } from "./model";
import { RowList } from "./row-list";
import { RowsField } from "./rows-field";
import type { ExperienceFormApi } from "./use-experience-form";

const MAX_ROWS = 10;
const FIGURES = ["minPeople", "maxPeople", "price"] as const satisfies readonly (keyof PricingRow)[];

/** Prices that the team keeps for itself: by size of group, or a single one. */
export function InternalPrices({ api: { form, errors, fieldId, set } }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const id = fieldId("pricing");

  return (
    <div className="grid grid-cols-1 gap-4">
      <RowsField id={id} label={t("form.prices.label")} hint={t("form.prices.hint")} error={errors.pricing}>
        <RowList
          id={id}
          rows={form.pricing}
          onChange={(rows) => set("pricing", rows)}
          newRow={newPricingRow}
          isBlank={isBlankRow}
          max={MAX_ROWS}
          nameOf={(number) => t("form.prices.number", { number })}
          addLabel={t("form.prices.add")}
        >
          {(row, index, change) => <PriceRow id={`${id}.${index}`} row={row} onChange={change} />}
        </RowList>
      </RowsField>

      {form.pricing.every(isBlankRow) && (
        <FormField id={fieldId("priceFrom")} label={t("form.prices.single")} error={errors.priceFrom}>
          <Input
            {...fieldA11y(fieldId("priceFrom"), { error: errors.priceFrom })}
            className="max-w-40"
            inputMode="numeric"
            autoComplete="off"
            value={form.priceFrom}
            onChange={(event) => set("priceFrom", event.target.value)}
          />
        </FormField>
      )}

      <SwitchRow
        id={fieldId("childrenDiscount")}
        label={t("form.prices.children")}
        hint={t("form.prices.childrenHint")}
        checked={form.childrenDiscount}
        onCheckedChange={(isOffered) => set("childrenDiscount", isOffered)}
      />
    </div>
  );
}

type PriceRowProps = { id: string; row: PricingRow; onChange: (change: Partial<PricingRow>) => void };

function PriceRow({ id, row, onChange }: PriceRowProps) {
  const { t } = useTranslation("experiences");
  const isUnfinished = isUnfinishedRow(row);
  return (
    <div className="grid gap-1.5">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {FIGURES.map((figure, index) => {
          // The list moves to the first control of a row by the id of the row.
          const inputId = index === 0 ? id : `${id}.${figure}`;
          return (
            <FormField key={figure} id={inputId} label={t(`form.prices.${figure}`)}>
              <Input
                id={inputId}
                inputMode="numeric"
                autoComplete="off"
                aria-describedby={isUnfinished ? `${id}-unfinished` : undefined}
                value={row[figure]}
                onChange={(event) => onChange({ [figure]: event.target.value })}
              />
            </FormField>
          );
        })}
      </div>
      {isUnfinished && (
        <p id={`${id}-unfinished`} className="text-xs text-foreground-secondary">
          {t("form.prices.unfinished")}
        </p>
      )}
    </div>
  );
}
