"use client";

import { ExternalLink, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { FormSection } from "@/components/shared/form-section";
import { Button } from "@/components/ui/button";
import { whatsappNumbers, whatsappUrl } from "@/utils/phone";
import { LineField } from "@/components/shared/line-field";
import { opensWhatsapp } from "./settings-model";
import { fieldId, type SettingsFormApi } from "./use-settings-form";

export function WhatsappSection({ api: { form, errors, change } }: { api: SettingsFormApi }) {
  const { t } = useTranslation("settings");
  const line = { type: "tel", className: "tabular-nums", maxLength: 20 };

  return (
    <FormSection title={t("whatsapp.title")} description={t("whatsapp.description")} className="gap-5">
      <LineField
        {...line}
        id={fieldId("whatsapp")}
        label={t("whatsapp.first")}
        hint={t("whatsapp.firstHint")}
        value={form.whatsapp}
        error={errors.whatsapp}
        onChange={(whatsapp) => change({ whatsapp }, "whatsapp")}
      />
      <LineField
        {...line}
        id={fieldId("whatsapp2")}
        label={t("whatsapp.second")}
        hint={t("whatsapp.secondHint")}
        value={form.whatsapp2}
        error={errors.whatsapp2}
        onChange={(whatsapp2) => change({ whatsapp2 }, "whatsapp2")}
      />
      <Preview numbers={whatsappNumbers(form.whatsapp, form.whatsapp2).filter(opensWhatsapp)} />
    </FormSection>
  );
}

/** What the visitors see with these numbers, and the same links to try. */
function Preview({ numbers }: { numbers: readonly string[] }) {
  const { t } = useTranslation("settings");
  return (
    <div className="grid grid-cols-1 gap-2.5 rounded-md bg-muted p-3">
      <div>
        <h3 className="text-13 font-semibold">{t("whatsapp.preview")}</h3>
        <p role="status" className="mt-0.5 text-13 text-foreground-secondary">
          {t(numbers.length === 0 ? "whatsapp.none" : numbers.length === 1 ? "whatsapp.one" : "whatsapp.two")}
        </p>
      </div>
      {numbers.length > 0 && (
        <ul className="grid grid-cols-1 gap-2">
          {numbers.map((number) => (
            <li key={number} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <span className="flex items-center gap-2 text-sm font-medium tabular-nums">
                <MessageCircle className="size-4 shrink-0" aria-hidden="true" />
                {number}
              </span>
              <Button asChild variant="outline" size="sm">
                <a href={whatsappUrl(number)} target="_blank" rel="noopener" aria-label={t("whatsapp.tryNumber", { number })}>
                  <ExternalLink aria-hidden="true" />
                  {t("whatsapp.try")}
                </a>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
