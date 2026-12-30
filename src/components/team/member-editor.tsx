"use client";

import { useLayoutEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { DraftCopyNotice } from "@/components/content/draft-copy-notice";
import { LanguageTabs } from "@/components/content/language-tabs";
import { LeaveGuard } from "@/components/content/leave-guard";
import { PublishBar } from "@/components/content/publish-bar";
import { TextField } from "@/components/content/text-field";
import { TranslationsPanel } from "@/components/content/translations-panel";
import { FormField } from "@/components/shared/form-field";
import { FormSection } from "@/components/shared/form-section";
import { ImageUploader } from "@/components/shared/image-uploader";
import { publicationTone, StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDraftCopy } from "@/hooks/use-draft-copy";
import { useWritingLocale } from "@/hooks/use-writing-locale";
import { CONTENT_LOCALES } from "@/modules/shared/content.schema";
import { TEAM_TEXTS } from "@/modules/team/team.texts";
import type { TeamMemberDTO } from "@/types/entities";
import { siteHref } from "@/utils/site-url";
import { fieldA11y } from "@/utils/validation";
import { ConsentField } from "./consent-field";
import { MEMBER_TEXT_FIELDS, MEMBER_TEXTS, missingTexts } from "./member-model";
import { MemberQuestion, type MemberQuestionKind } from "./member-question";
import { SpokenLanguages } from "./spoken-languages";
import { useMemberForm, type MemberFormApi, type SaveIntent } from "./use-member-form";

/** A person of the team, on one page. Without `member`: a new one. */
export function MemberEditor({ member }: { member?: TeamMemberDTO }) {
  const { t } = useTranslation("team");
  const { t: tContent } = useTranslation("content");
  const router = useRouter();
  const [question, setQuestion] = useState<MemberQuestionKind | null>(null);
  const [isOpening, startOpening] = useTransition();
  const api = useMemberForm(member);
  const { form, saved, isDirty, isOnline, validate, save, reset } = api;
  const isBusy = api.isSaving || isOpening;
  const name = form.name.trim();

  const copy = useDraftCopy(`member:${saved?.id ?? "new"}`, api);

  // Pages stay mounted: a question left open would still cover the screen when the page comes back.
  useLayoutEffect(() => () => setQuestion(null), []);

  /** Saves and stays here; a person who has just been added opens on their own page. */
  const saveHere = async (intent: SaveIntent) => {
    setQuestion(null);
    const result = await save(intent);
    if (!result || saved) return;
    copy.drop();
    startOpening(() => {
      router.replace(`/admin/team/${result.id}/edit`);
      reset();
    });
  };

  const saveAndLeave = async () => {
    const result = await save();
    if (result && !saved) {
      copy.drop();
      reset();
    }
    return result !== null;
  };

  return (
    <>
      <LeaveGuard
        isDirty={isDirty}
        onSave={saveAndLeave}
        onDiscard={() => reset(saved)}
        saveLabel={isOnline ? tContent("publishing.publishAndLeave") : undefined}
      />
      <DraftCopyNotice copy={copy} />

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
        <div className="min-w-0 flex-1 basis-60">
          <h1 className="text-22 font-semibold break-words">{name || t("newTitle")}</h1>
          <div className="mt-1.5">
            {saved ? (
              <StatusBadge tone={publicationTone(saved.published)}>
                {tContent(saved.published ? "publishing.online" : "publishing.draft")}
              </StatusBadge>
            ) : (
              <p className="text-13 text-muted-foreground">{t("newDescription")}</p>
            )}
          </div>
        </div>
        {saved?.published && (
          <Button asChild variant="outline">
            <a href={siteHref("/about")} target="_blank" rel="noopener">
              <ExternalLink aria-hidden="true" />
              {t("viewPage")}
            </a>
          </Button>
        )}
      </div>

      {/* While it is saved nothing can be typed: the form starts again from what was stored. */}
      <div inert={isBusy} className="grid max-w-3xl grid-cols-1 gap-4">
        <PersonSection api={api} />
        <TextSections api={api} />
        <FormSection title={t("form.agreement")}>
          <ConsentField
            id={api.fieldId("hasConsent")}
            checked={form.hasConsent}
            onChange={(hasConsent) => api.set("hasConsent", hasConsent)}
            leavesSite={!!saved?.published && !form.hasConsent}
            error={api.errors.hasConsent}
          />
        </FormSection>
      </div>

      <PublishBar
        isOnline={isOnline}
        isSaved={!!saved}
        isDirty={isDirty}
        isBusy={isBusy}
        onSave={() => void saveHere("keep")}
        onPublish={() => validate("publish") && setQuestion("publish")}
        onUnpublish={() => setQuestion("unpublish")}
      />
      <MemberQuestion
        kind={question}
        name={name}
        member={saved}
        onClose={() => setQuestion(null)}
        onConfirm={(kind) => void saveHere(kind === "publish" ? "publish" : "unpublish")}
      />
    </>
  );
}

function PersonSection({ api }: { api: MemberFormApi }) {
  const { t } = useTranslation("team");
  const { form, errors, fieldId, set } = api;
  const nameId = fieldId("name");
  const photoId = fieldId("photo");

  return (
    <FormSection title={t("form.person")} className="gap-5">
      <FormField id={nameId} label={t("form.fields.name")} required error={errors.name}>
        <Input
          {...fieldA11y(nameId, { error: errors.name })}
          value={form.name}
          maxLength={191}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => set("name", event.target.value)}
        />
      </FormField>
      <FormField id={photoId} label={t("form.fields.photo")} hint={t("form.hints.photo")} error={errors.photo}>
        <ImageUploader
          id={photoId}
          value={form.photo}
          alt={t("form.photoOf", { name: form.name.trim() })}
          describedBy={`${photoId}-hint`}
          onChange={(photo) => set("photo", photo)}
        />
      </FormField>
      <SpokenLanguages
        id={fieldId("languages")}
        label={t("form.fields.languages")}
        value={form.languages}
        onChange={(languages) => set("languages", languages)}
      />
      <TextField
        id={fieldId("certifications")}
        spec={TEAM_TEXTS.certifications}
        lang="en"
        label={t("form.fields.certifications")}
        hint={t("form.hints.certifications")}
        value={form.certifications}
        rows={2}
        error={errors.certifications}
        onChange={(value) => set("certifications", value as string)}
      />
    </FormSection>
  );
}

function TextSections({ api }: { api: MemberFormApi }) {
  const { t } = useTranslation("team");
  const [locale, setLocale] = useWritingLocale();
  const { form, references, errors, fieldId, setText, markRead } = api;
  const missing = Object.fromEntries(CONTENT_LOCALES.map((language) => [language, missingTexts(form.texts, language).length]));

  return (
    <>
      <FormSection title={t("form.texts")}>
        <LanguageTabs value={locale} onChange={setLocale} missing={missing} />
        {MEMBER_TEXT_FIELDS.map((field) => (
          <TextField
            key={field}
            id={fieldId(`texts.${locale}.${field}`)}
            spec={MEMBER_TEXTS[field]}
            lang={locale}
            label={t(`form.fields.${field}`)}
            hint={t(`form.hints.${field}`)}
            value={form.texts[locale][field]}
            rows={5}
            error={errors[`texts.${locale}.${field}`]}
            onChange={(value) => setText(locale, field, value as string)}
          />
        ))}
      </FormSection>
      <FormSection title={t("form.translations")}>
        <TranslationsPanel
          specs={MEMBER_TEXTS}
          fields={MEMBER_TEXT_FIELDS}
          labelOf={(field) => t(`form.fields.${field}`)}
          texts={form.texts}
          references={references}
          source={locale}
          errors={errors}
          fieldId={fieldId}
          onChange={(language, field, value) => setText(language, field, value as string)}
          onRead={markRead}
        />
      </FormSection>
    </>
  );
}
