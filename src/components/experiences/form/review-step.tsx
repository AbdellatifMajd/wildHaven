"use client";

import { useTranslation } from "react-i18next";
import { CheckList } from "@/components/content/check-list";
import { SearchPanel } from "@/components/content/search-panel";
import { TranslationsPanel } from "@/components/content/translations-panel";
import { ExperiencePreview } from "@/components/preview/experience-preview";
import type { DestinationRef } from "@/components/preview/linked";
import { FormSection } from "@/components/shared/form-section";
import { localizeName } from "@/components/site/place";
import { EXPERIENCE_TEXTS, type ExperienceTextField } from "@/modules/experiences/experience.texts";
import type { ContentLocale } from "@/modules/shared/content.schema";
import { nextPath } from "./address";
import { AdvancedOptions } from "./advanced-options";
import { checkLabel } from "./check-label";
import { experienceChecks } from "./checks";
import { namedChoices } from "./choices";
import { ExperienceAssistant } from "./experience-assistant";
import { baseTitle, type ExperienceForm } from "./model";
import { recapOf } from "./recap";
import { automaticSearchTexts } from "./search-texts";
import { useDestinations } from "./use-destinations";
import type { ExperienceFormApi } from "./use-experience-form";

const SEARCH_FIELDS: readonly ExperienceTextField[] = ["metaTitle", "metaDescription"];
/** The search texts have their own block, with what Google shows. */
const TRANSLATED_FIELDS = (Object.keys(EXPERIENCE_TEXTS) as ExperienceTextField[]).filter((field) => !SEARCH_FIELDS.includes(field));

type ReviewStepProps = {
  api: ExperienceFormApi;
  /** Language of the Google result: looking at another one does not change the one being written. */
  searchLocale: ContentLocale;
  onSearchLocaleChange: (locale: ContentLocale) => void;
};

/** Last step: what is about to be published, what is missing, how it looks, then what can still be improved. */
export function ReviewStep({ api, searchLocale, onSearchLocaleChange }: ReviewStepProps) {
  const { t, i18n } = useTranslation("experiences");
  const { form, saved, locale, goTo } = api;
  const destinations = useDestinations(saved);

  return (
    <div className="grid grid-cols-1 gap-4">
      <FormSection title={t(saved?.published ? "review.titleOnline" : "review.title")}>
        <p className="text-sm font-medium">{recapOf(form, locale, t, i18n.language)}</p>
        <CheckList
          items={experienceChecks(form, locale).map((check) => ({
            key: `${check.id} ${check.path}`,
            label: checkLabel(check, t, i18n.language),
            isRequired: check.isRequired,
            isDone: check.isDone,
            onFix: () => goTo(check.path),
          }))}
        />
      </FormSection>
      <FormSection title={t("review.preview")} description={t("review.previewHint")}>
        <ExperiencePreview form={form} locale={locale} destinations={destinations} />
      </FormSection>
      <FormSection title={t("review.translations")} description={t("review.translationsHint")}>
        <OtherLanguages api={api} />
      </FormSection>
      <FormSection title={t("review.search")} description={t("review.searchHint")}>
        {baseTitle(form.texts) ? (
          <SearchResult api={api} destinations={destinations} locale={searchLocale} onLocaleChange={onSearchLocaleChange} />
        ) : (
          <p className="text-13 text-foreground-secondary">{t("review.searchEmpty")}</p>
        )}
      </FormSection>
      <AdvancedOptions api={api} />
    </div>
  );
}

function OtherLanguages({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const { form, references, locale, errors, fieldId, setText, markRead } = api;
  const named = (texts: ExperienceForm["texts"]) => namedChoices(texts, locale);

  return (
    <TranslationsPanel
      specs={EXPERIENCE_TEXTS}
      fields={TRANSLATED_FIELDS}
      labelOf={(field) => t(`form.fields.${field}`)}
      texts={named(form.texts)}
      references={{ en: named(references.en), fr: named(references.fr), es: named(references.es) }}
      source={locale}
      errors={errors}
      fieldId={fieldId}
      onChange={setText}
      onRead={markRead}
      renderAction={(target) => (
        <ExperienceAssistant api={api} fields={TRANSLATED_FIELDS} task="translate" target={target} label={t("review.suggestTranslation")} />
      )}
    />
  );
}

type SearchResultProps = {
  api: ExperienceFormApi;
  destinations: readonly DestinationRef[];
  locale: ContentLocale;
  onLocaleChange: (locale: ContentLocale) => void;
};

function SearchResult({ api, destinations, locale, onLocaleChange }: SearchResultProps) {
  const { t } = useTranslation("experiences");
  const { form, saved, errors, fieldId, setText } = api;
  // The first destination with a page of its own: the site names it in the title.
  const destination = destinations.find(({ id, published }) => published && form.destinationIds.includes(id));
  const automatic = automaticSearchTexts(form, locale, destination && localizeName(destination, locale).name);

  return (
    <SearchPanel
      locale={locale}
      onLocaleChange={onLocaleChange}
      path={nextPath(form, saved, locale)}
      metaTitle={form.texts[locale].metaTitle}
      metaDescription={form.texts[locale].metaDescription}
      automaticTitle={automatic.title}
      automaticDescription={automatic.description}
      errors={errors}
      fieldId={fieldId}
      onChange={(field, value) => setText(locale, field, value)}
      action={<ExperienceAssistant api={api} fields={SEARCH_FIELDS} task="search" target={locale} label={t("review.suggestSearch")} />}
    />
  );
}
