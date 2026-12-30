"use client";

import { ExternalLink, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { LanguageTabs } from "@/components/content/language-tabs";
import { publicationTone, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { siteHref } from "@/utils/site-url";
import { savedPath } from "./address";
import { missingTexts } from "./checks";
import { baseTitle, unreadableParts } from "./model";
import type { ExperienceFormApi } from "./use-experience-form";

/** What does not change from one step to the next: the name, the state, the page itself, the language being written. */
export function EditorTop({ api }: { api: ExperienceFormApi }) {
  const { t } = useTranslation("experiences");
  const { form, saved, isDirty, locale, setLocale } = api;
  const missing = Object.fromEntries(CONTENT_LOCALES.map((language) => [language, missingTexts(form, language).length]));
  const name = form.texts[locale].title.trim() || baseTitle(form.texts);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-22 font-semibold break-words">{name || t("newTitle")}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            {saved && <StatusBadge tone={publicationTone(saved.published)}>{t(saved.published ? "form.state.online" : "form.state.draft")}</StatusBadge>}
            {/* On a computer, the bar at the bottom says it. */}
            {saved && isDirty && <span className="text-13 text-foreground-secondary sm:hidden">{t("form.state.unsaved")}</span>}
            {!saved && <p className="text-13 text-muted-foreground">{t("newDescription")}</p>}
          </div>
        </div>
        {saved?.published && (
          <Button asChild variant="outline">
            <a href={siteHref(savedPath(saved, locale))} target="_blank" rel="noopener">
              <ExternalLink aria-hidden="true" />
              {t("form.viewPage")}
            </a>
          </Button>
        )}
      </div>

      {saved &&
        unreadableParts(saved).map((part) => (
          <p key={part} role="alert" className="flex items-start gap-2.5 rounded-md border border-border-strong bg-muted p-3 text-13">
            <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
            {t(`form.unreadable.${part}`)}
          </p>
        ))}

      <LanguageTabs value={locale} onChange={setLocale} missing={missing} />
    </>
  );
}
