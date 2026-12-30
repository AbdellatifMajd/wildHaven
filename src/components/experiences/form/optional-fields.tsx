"use client";

import { useId } from "react";
import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import { toSections } from "@/modules/experiences/details";
import { isWritten } from "@/modules/shared/text-fields";
import { toLines } from "@/utils/text";
import { ChoiceRows } from "./choice-rows";
import { DestinationsField } from "./destinations-field";
import { ExperienceAssistant } from "./experience-assistant";
import { ExperienceText } from "./experience-text";
import { RowsField } from "./rows-field";
import { SectionRows } from "./section-rows";
import type { ExperienceFormApi } from "./use-experience-form";

/** What makes the page richer and is never required, each part folded until it holds something. */
export function OptionalFields({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const headingId = useId();
  const { form, saved, errors, fieldId, locale, setText } = api;
  const texts = form.texts[locale];
  const [details, formulas] = [`texts.${locale}.details`, `texts.${locale}.formulas`];

  return (
    <section aria-labelledby={headingId} className="grid grid-cols-1 gap-3 border-t pt-6">
      <h2 id={headingId} className="mb-1 text-15 font-semibold">
        {t("form.optional.title")}
      </h2>

      <FoldedSection heading="h3" title={t("form.fields.highlights")} hint={t("form.optional.highlights")} count={toLines(texts.highlights).length}>
        <ExperienceText api={api} field="highlights" label={t("form.labels.highlights")} rows={3} />
      </FoldedSection>

      <FoldedSection heading="h3" title={t("form.fields.guideTip")} hint={t("form.optional.guideTip")} count={Number(isWritten(texts.guideTip))}>
        <ExperienceText api={api} field="guideTip" label={t("form.labels.guideTip")} rows={2} />
      </FoldedSection>

      <FoldedSection heading="h3" title={t("form.fields.destinations")} hint={t("form.optional.destinations")} count={form.destinationIds.length}>
        <DestinationsField api={api} />
      </FoldedSection>

      <FoldedSection heading="h3" title={t("form.fields.faq")} hint={t("form.optional.faq")} count={texts.faq.filter((row) => isWritten([row])).length}>
        <ExperienceText api={api} field="faq" label={t("form.labels.faq")} />
        <div className="justify-self-start">
          <ExperienceAssistant api={api} fields={["faq"]} task="faq" label={t("form.suggestQuestions")} />
        </div>
      </FoldedSection>

      <FoldedSection heading="h3" title={t("form.fields.details")} hint={t("form.optional.details")} count={toSections(texts.details).length}>
        <RowsField id={fieldId(details)} label={t("form.labels.details")} error={errors[details]}>
          <SectionRows
            // Rows are kept as typed: another language or a new save starts from its own text.
            key={`${locale}-${saved?.updatedAt}`}
            id={fieldId(details)}
            value={texts.details}
            onChange={(value) => setText(locale, "details", value)}
            lang={locale}
          />
        </RowsField>
      </FoldedSection>

      <FoldedSection heading="h3" title={t("form.fields.formulas")} hint={t("form.optional.formulas")} count={toLines(texts.formulas).length}>
        <RowsField id={fieldId(formulas)} label={t("form.labels.formulas")} hint={t("form.choices.hint")} error={errors[formulas]}>
          <ChoiceRows key={`${locale}-${saved?.updatedAt}`} api={api} />
        </RowsField>
      </FoldedSection>

      <FoldedSection heading="h3" title={t("form.fields.extras")} hint={t("form.optional.extras")} count={toLines(texts.extras).length}>
        <ExperienceText api={api} field="extras" label={t("form.labels.extras")} rows={3} />
      </FoldedSection>
    </section>
  );
}
