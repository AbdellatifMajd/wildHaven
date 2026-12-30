"use client";

import { useLayoutEffect, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, TriangleAlert } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DraftCopyNotice } from "@/components/content/draft-copy-notice";
import { LanguageTabs } from "@/components/content/language-tabs";
import { LeaveGuard } from "@/components/content/leave-guard";
import { NewerVersionNotice } from "@/components/content/newer-version-notice";
import { PublishBar } from "@/components/content/publish-bar";
import { SaveQuestions, type SaveQuestion } from "@/components/experiences/form/save-questions";
import { publicationTone, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { useDraftCopy } from "@/hooks/use-draft-copy";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { siteHref } from "@/utils/site-url";
import { addressChange, pathOf } from "./page-address";
import { missingTexts, nameIn, type PageForm, type SavedPage } from "./page-model";
import type { PageFormApi, SaveIntent } from "./use-page-form";

type PageEditorProps<F extends PageForm, D extends SavedPage> = {
  api: PageFormApi<F, D>;
  /** Address of the list: "/admin/destinations". */
  list: string;
  /** Title of the screen as long as the page has no name, and what a draft needs. */
  newTitle: string;
  newDescription: string;
  /** Some texts that are stored cannot be read. */
  isUnreadable: boolean;
  children: ReactNode;
};

/** The frame of the form of a destination or of a travel guide: one page, its state, its language, and the bar that saves it. */
export function PageEditor<F extends PageForm, D extends SavedPage>({ api, list, newTitle, newDescription, isUnreadable, children }: PageEditorProps<F, D>) {
  const { t } = useTranslation("experiences");
  const { t: tContent } = useTranslation("content");
  const router = useRouter();
  const [question, setQuestion] = useState<SaveQuestion | null>(null);
  const [isOpening, startOpening] = useTransition();
  const { model, form, saved, isDirty, isOnline, locale, setLocale, validate, save, restart } = api;
  const [name] = model.pageTexts;
  const isBusy = api.isSaving || isOpening;
  const address = addressChange(model, form, saved);
  const title = String(form.texts[locale][name]).trim() || nameIn(form.texts, name);
  const missing = Object.fromEntries(CONTENT_LOCALES.map((language) => [language, missingTexts(model.specs, form.texts, language).length]));

  const copy = useDraftCopy(`${model.kind}:${saved?.id ?? "new"}`, api);

  // Pages stay mounted: a question left open would still cover the screen when the page comes back.
  useLayoutEffect(() => () => setQuestion(null), []);

  /** Saves and stays here; a page that has just been created opens in its own form. */
  const saveHere = async (intent: SaveIntent, change?: Partial<F>) => {
    setQuestion(null);
    const result = await save(intent, change);
    if (!result || saved) return;
    copy.drop();
    startOpening(() => {
      router.replace(`${list}/${result.id}/edit`);
      restart();
    });
  };

  /** The address that visitors know never changes without a question. */
  const askAddress = () => validate("keep") && setQuestion("address");

  const saveAndLeave = async () => {
    if (isOnline && address) {
      askAddress();
      return false;
    }
    const result = await save();
    if (result && !saved) {
      copy.drop();
      restart();
    }
    return result !== null;
  };

  return (
    <>
      <LeaveGuard
        isDirty={isDirty}
        onSave={saveAndLeave}
        onDiscard={() => restart(saved)}
        // One version only: saving a page that is online publishes it.
        saveLabel={isOnline ? tContent("publishing.publishAndLeave") : undefined}
      />
      <DraftCopyNotice copy={copy} />
      <NewerVersionNotice newer={api.newer} />

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-22 font-semibold break-words">{title || newTitle}</h1>
          <div className="mt-1.5">
            {saved ? (
              <StatusBadge tone={publicationTone(isOnline)}>{tContent(isOnline ? "publishing.online" : "publishing.draft")}</StatusBadge>
            ) : (
              <p className="text-13 text-muted-foreground">{newDescription}</p>
            )}
          </div>
        </div>
        {saved && isOnline && (
          <Button asChild variant="outline">
            <a href={siteHref(pathOf(model.kind, saved.slug, locale))} target="_blank" rel="noopener">
              <ExternalLink aria-hidden="true" />
              {t("form.viewPage")}
            </a>
          </Button>
        )}
      </div>
      {isUnreadable && (
        <p role="alert" className="flex items-start gap-2.5 rounded-md border border-border-strong bg-muted p-3 text-13">
          <TriangleAlert className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
          {t("form.unreadable.translations")}
        </p>
      )}
      <LanguageTabs value={locale} onChange={setLocale} missing={missing} />

      {/* While it is saved, or read again, nothing can be typed: the form starts again from what is stored. */}
      <div inert={isBusy || api.newer.isReading} className="grid grid-cols-1 gap-4">
        {children}
      </div>

      <PublishBar
        isOnline={isOnline}
        isSaved={!!saved}
        isDirty={isDirty}
        isBusy={isBusy}
        onSave={() => (isOnline && address ? askAddress() : void saveHere("keep"))}
        onPublish={() => validate("publish") && setQuestion("publish")}
        onUnpublish={() => setQuestion("unpublish")}
      />
      <SaveQuestions
        question={question}
        recap={title}
        address={address}
        onClose={() => setQuestion(null)}
        onPublish={() => void saveHere("publish")}
        onUnpublish={() => void saveHere("unpublish")}
        onChangeAddress={() => void saveHere("keep")}
        onKeepAddress={() => void saveHere("keep", { slug: saved?.slug } as Partial<F>)}
      />
    </>
  );
}
