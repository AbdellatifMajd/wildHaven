"use client";

import { useTranslation } from "react-i18next";
import { FoldedSection } from "@/components/content/folded-section";
import { LanguageTabs } from "@/components/content/language-tabs";
import { TextField } from "@/components/content/text-field";
import { TranslationsPanel } from "@/components/content/translations-panel";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { CONTENT_LOCALES, type ContentLocale } from "@/modules/shared/content.schema";
import { LineField } from "@/components/shared/line-field";
import { ABOUT_TEXTS, type SettingsForm } from "./settings-model";
import { fieldId, type SettingsFormApi } from "./use-settings-form";

/** "Qui sommes-nous ?", in the three languages of the site. */
export function AboutSection({ api: { form, opened, references, errors, change, markRead } }: { api: SettingsFormApi }) {
  const { t } = useTranslation("settings");
  const [locale, setLocale] = useWritingLocale();
  const { texts } = form;
  const write = (language: ContentLocale, about: string) => change({ texts: { ...texts, [language]: { about } } }, `texts.${language}.about`);

  return (
    <FoldedSection title={t("about.title")} hint={t("about.description")} count={writtenIn(opened) + (opened.licence ? 1 : 0)}>
      <div id={fieldId("about")} tabIndex={-1} className="grid grid-cols-1 gap-4 outline-none">
        <LanguageTabs value={locale} onChange={setLocale} missing={missingIn(form)} />
        <TextField
          id={fieldId(`texts.${locale}.about`)}
          spec={ABOUT_TEXTS.about}
          lang={locale}
          label={t("about.text")}
          hint={t("about.textHint")}
          rows={6}
          value={texts[locale].about}
          error={errors[`texts.${locale}.about`]}
          onChange={(value) => write(locale, value as string)}
        />
      </div>
      <div className="grid grid-cols-1 gap-2.5">
        <h3 className="text-13 font-semibold">{t("about.translations")}</h3>
        <TranslationsPanel
          specs={ABOUT_TEXTS}
          fields={["about"]}
          labelOf={() => t("about.text")}
          texts={texts}
          references={references}
          source={locale}
          errors={errors}
          fieldId={fieldId}
          onChange={(language, _field, value) => write(language, value as string)}
          onRead={markRead}
        />
      </div>
      <LineField
        id={fieldId("licence")}
        label={t("about.licence")}
        hint={t("about.licenceHint")}
        maxLength={191}
        value={form.licence}
        error={errors.licence}
        onChange={(licence) => change({ licence }, "licence")}
      />
    </FoldedSection>
  );
}

const writtenIn = ({ texts }: SettingsForm) => CONTENT_LOCALES.filter((locale) => texts[locale].about.trim()).length;

/** Languages still to be written, once one is. */
const missingIn = (form: SettingsForm) =>
  writtenIn(form) === 0 ? {} : Object.fromEntries(CONTENT_LOCALES.map((locale) => [locale, form.texts[locale].about.trim() ? 0 : 1]));
