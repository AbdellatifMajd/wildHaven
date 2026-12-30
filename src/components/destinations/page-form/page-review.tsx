"use client";

import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { AssistantPanelProps } from "@/components/content/assistant/assistant-panel";
import { FoldedSection } from "@/components/content/folded-section";
import { SearchPanel } from "@/components/content/search-panel";
import { TranslationsPanel } from "@/components/content/translations-panel";
import { toAddress } from "@/components/experiences/form/model";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { Input } from "@/components/ui/input";
import { slugify } from "@/lib/slugify";
import type { ContentLocale } from "@/modules/shared/content.schema";
import type { TextValue } from "@/modules/shared/text-fields";
import { SITE_URL } from "@/utils/site-url";
import { fieldA11y } from "@/utils/validation";
import { addressChange, nextPath, wasOnline } from "./page-address";
import { nameIn, SEARCH_FIELDS, type FieldOf, type PageForm, type SavedPage } from "./page-model";
import type { PageFormApi } from "./use-page-form";

/** What the writing assistant is asked, and where its button is. */
export type AssistantRequest<F extends string> = Pick<AssistantPanelProps<F>, "fields" | "task" | "target" | "label">;

type PageReviewProps<F extends PageForm, D extends SavedPage> = {
  api: PageFormApi<F, D>;
  checks: ReactNode;
  preview: ReactNode;
  /** The title and the text that Google gets when nobody wrote them. */
  automaticTexts: (locale: ContentLocale) => { title: string; description: string };
  assistant: (request: AssistantRequest<FieldOf<F>>) => ReactNode;
};

/** The end of the form: what is missing, how the page looks, then its other languages, Google and its address. */
export function PageReview<F extends PageForm, D extends SavedPage>({ api, checks, preview, automaticTexts, assistant }: PageReviewProps<F, D>) {
  const { t } = useTranslation("experiences");
  const { t: tPage } = useTranslation("destinations");
  const { model, form, references, saved, isOnline, locale, searchLocale, setSearchLocale, errors, fieldId, setText } = api;
  const fields = Object.keys(model.specs) as FieldOf<F>[];
  type Texts = Record<ContentLocale, Record<FieldOf<F>, TextValue>>;
  const translated = fields.filter((field) => !SEARCH_FIELDS.includes(field));
  const searched = fields.filter((field) => SEARCH_FIELDS.includes(field));
  const automatic = automaticTexts(searchLocale);

  return (
    <>
      <FormSection title={t(isOnline ? "review.titleOnline" : "review.title")}>{checks}</FormSection>
      <FormSection title={t("review.preview")} description={t("review.previewHint")}>
        {preview}
      </FormSection>
      <FormSection title={t("review.translations")} description={t("review.translationsHint")}>
        <TranslationsPanel
          specs={model.specs}
          fields={translated}
          labelOf={api.labelOf}
          texts={form.texts as Texts}
          references={references as Record<ContentLocale, Texts>}
          source={locale}
          errors={errors}
          fieldId={fieldId}
          onChange={setText}
          onRead={api.markRead}
          renderAction={(target) => assistant({ fields: translated, task: "translate", target, label: t("review.suggestTranslation") })}
        />
      </FormSection>
      <FormSection title={t("review.search")} description={tPage(`page.searchHint.${model.kind}`)}>
        {nameIn(form.texts, model.pageTexts[0]) ? (
          <SearchPanel
            locale={searchLocale}
            onLocaleChange={setSearchLocale}
            path={nextPath(model, form, saved, searchLocale)}
            metaTitle={String(form.texts[searchLocale].metaTitle)}
            metaDescription={String(form.texts[searchLocale].metaDescription)}
            automaticTitle={automatic.title}
            automaticDescription={automatic.description}
            errors={errors}
            fieldId={fieldId}
            onChange={(field, value) => setText(searchLocale, field as FieldOf<F>, value)}
            action={assistant({ fields: searched, task: "search", target: searchLocale, label: t("review.suggestSearch") })}
          />
        ) : (
          <p className="text-13 text-foreground-secondary">{t("review.searchEmpty")}</p>
        )}
      </FormSection>
      <FoldedSection title={t("form.advanced.title")} hint={t("form.address.label")}>
        <AddressField api={api} />
      </FoldedSection>
    </>
  );
}

/** The end of the address. It is made valid while it is typed, and shown whole. */
function AddressField<F extends PageForm, D extends SavedPage>({ api: { model, form, saved, errors, fieldId, set } }: { api: PageFormApi<F, D> }) {
  const { t } = useTranslation("experiences");
  const { t: tPage } = useTranslation("destinations");
  const id = fieldId("slug");
  const change = addressChange(model, form, saved);
  const note = change ? t("form.address.willChange", change) : wasOnline(saved) ? t("form.address.online") : saved ? tPage("page.addressDraft") : t("form.address.automatic");

  return (
    <FormField
      id={id}
      className="max-w-3xl"
      label={t("form.address.label")}
      error={errors.slug}
      hint={
        <>
          <span className="block break-all text-foreground-secondary">{`${SITE_URL.replace(/^https?:\/\//, "")}${nextPath(model, form, saved)}`}</span>
          <span className="mt-0.5 block">{note}</span>
        </>
      }
    >
      <Input
        {...fieldA11y(id, { error: errors.slug, hint: true })}
        value={form.slug}
        maxLength={191}
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        onChange={(event) => set("slug", toAddress(event.target.value))}
        onBlur={() => {
          // An address that was refused keeps its error until it is another one.
          const address = slugify(form.slug);
          if (address !== form.slug) set("slug", address);
        }}
      />
    </FormField>
  );
}
