"use client";

import { useTranslation } from "react-i18next";
import { CheckList } from "@/components/content/check-list";
import { brokenLinks, unlinkedPages } from "@/components/content/page-links";
import { checkLabel } from "@/components/experiences/form/check-label";
import type { Check } from "@/components/experiences/form/checks";
import { useSitePages } from "@/components/shared/rich-text/site-pages";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { useGetBlogsQuery } from "@/store/api/blogs-api";
import { useGetDestinationsQuery } from "@/store/api/destinations-api";
import { useGetExperiencesQuery } from "@/store/api/experiences-api";
import { pathOf } from "./page-address";
import { answerChecks, languageChecks } from "./page-checks";
import type { PageForm, SavedPage } from "./page-model";
import type { PageFormApi } from "./use-page-form";

/** A line of the checks: what to do, or the short name of what is done. */
export type PageCheck = { path: string; label: string; isRequired?: boolean; isDone: boolean };

/** Pages worth a link: more than a few would be a chore, not advice. */
const MAX_LINKS = 3;

type PageChecksProps<F extends PageForm, D extends SavedPage> = {
  api: PageFormApi<F, D>;
  /** Advice about what only this kind of page has. */
  advice: readonly PageCheck[];
  /** The same, with the words of the experiences. */
  photos: readonly Check[];
};

/** What the page still needs before it is published, then what would make it better. */
export function PageChecks<F extends PageForm, D extends SavedPage>({ api, advice, photos }: PageChecksProps<F, D>) {
  const { t, i18n } = useTranslation("destinations");
  const { t: tx } = useTranslation("experiences");
  const { model, form, goTo } = api;
  const links = useLinkAdvice(api);

  const needs = model.needsOf(form).map(({ need, path, isDone }): PageCheck => ({
    path,
    isRequired: true,
    isDone,
    label: t(isDone ? `page.needs.done.${need}` : `page.needs.${need}`),
  }));
  const common = [...photos, ...answerChecks(form), ...languageChecks({ ...model, texts: form.texts })].map((check): PageCheck => ({
    ...check,
    label: checkLabel(check, tx, i18n.language),
  }));

  // Two links with the same words are one thing to correct.
  const lines = new Map([...needs, ...advice, ...links, ...common].map((line) => [`${line.path} ${line.label}`, line]));

  return (
    <CheckList
      items={[...lines].map(([key, { path, label, isRequired = false, isDone }]) => ({
        key,
        label,
        isRequired,
        isDone,
        onFix: () => goTo(path),
      }))}
    />
  );
}

/** Links that lead nowhere, then contents of the site named without a link, in each language. */
function useLinkAdvice<F extends PageForm, D extends SavedPage>({ model, form, saved }: PageFormApi<F, D>): PageCheck[] {
  const { t } = useTranslation("destinations");
  const pages = { en: useSitePages("en"), fr: useSitePages("fr"), es: useSitePages("es") };
  const isKnown = [useGetExperiencesQuery(), useGetDestinationsQuery(), useGetBlogsQuery()].every(({ data }) => data);
  const [, body] = model.pageTexts;
  const own = saved && pathOf(model.kind, saved.slug);
  // Until the pages are known, every link would seem to lead nowhere.
  if (!isKnown) return [];

  const inEachLanguage = CONTENT_LOCALES.map((locale) => {
    const html = String(form.texts[locale][body]);
    const path = `texts.${locale}.${body}`;
    const line = { path, isDone: false } as const;
    return {
      broken: brokenLinks(html, pages[locale]).map(({ words }) => ({ ...line, label: t("page.links.broken", { words }) })),
      unlinked: unlinkedPages(html, pages[locale])
        .filter((page) => page.path !== own)
        .map(({ title }) => ({ ...line, label: t("page.links.unlinked", { title }) })),
    };
  });
  return [...inEachLanguage.flatMap(({ broken }) => broken), ...inEachLanguage.flatMap(({ unlinked }) => unlinked).slice(0, MAX_LINKS)];
}
