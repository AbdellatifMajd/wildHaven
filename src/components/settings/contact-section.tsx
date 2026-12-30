"use client";

import { useTranslation } from "react-i18next";
import { groupA11y } from "@/components/content/text-control";
import { RowList } from "@/components/experiences/form/row-list";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Input } from "@/components/ui/input";
import { fieldA11y } from "@/utils/validation";
import { LineField } from "@/components/shared/line-field";
import { PHONES_MAX } from "./settings-model";
import { fieldId, type SettingsFormApi } from "./use-settings-form";

export function ContactSection({ api: { form, errors, change, setPhones } }: { api: SettingsFormApi }) {
  const { t } = useTranslation("settings");
  const phones = fieldId("phones");

  return (
    <FormSection title={t("contact.title")} description={t("contact.description")} className="gap-5">
      <LineField
        id={fieldId("place")}
        label={t("contact.place")}
        hint={t("contact.placeHint")}
        required
        maxLength={191}
        value={form.place}
        error={errors.place}
        onChange={(place) => change({ place }, "place")}
      />
      <LineField
        id={fieldId("email")}
        label={t("contact.email")}
        hint={t("contact.emailHint")}
        type="email"
        maxLength={191}
        value={form.email}
        error={errors.email}
        onChange={(email) => change({ email }, "email")}
      />
      <FormField id={phones} label={t("contact.phones")} labelFor={null} hint={t("contact.phonesHint")} error={errors.phones}>
        <div {...groupA11y({ id: phones, error: errors.phones, hasHint: true })} className="outline-none">
          <RowList
            id={phones}
            rows={form.phones}
            onChange={setPhones}
            newRow={() => ({ number: "" })}
            isBlank={({ number }) => !number.trim()}
            max={PHONES_MAX}
            nameOf={(number) => t("contact.phone", { number })}
            addLabel={t("contact.addPhone")}
            isOrdered
          >
            {({ number }, index, set) => {
              const id = `${phones}.${index}`;
              const error = errors[`phones.${index}`];
              return (
                <div className="grid grid-cols-1 gap-1.5">
                  <Input
                    {...fieldA11y(id, { error })}
                    aria-label={t("contact.phone", { number: index + 1 })}
                    type="tel"
                    autoComplete="off"
                    className="tabular-nums"
                    value={number}
                    onChange={(event) => set({ number: event.target.value })}
                  />
                  {error && (
                    <p id={`${id}-error`} className="text-xs font-medium text-destructive">
                      {error}
                    </p>
                  )}
                </div>
              );
            }}
          </RowList>
        </div>
      </FormField>
    </FormSection>
  );
}
